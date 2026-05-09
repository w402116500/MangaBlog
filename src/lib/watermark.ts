import sharp, { Blend } from 'sharp'
import { WatermarkConfig } from '@/types/watermark'
import TextToSVG from 'text-to-svg'
import path from 'path'
import fs from 'fs'

// Helper to load font
function loadTextToSVG(fontFilename?: string): TextToSVG | null {
  try {
    const fontDir = path.join(process.cwd(), 'public/fonts');

    // If specific font requested, try to load it
    if (fontFilename) {
      const fontPath = path.join(fontDir, fontFilename);
      if (fs.existsSync(fontPath)) {
        return TextToSVG.loadSync(fontPath);
      }
    }

    // Default Fallback Logic
    // Priority: LXGW (Open Source Chinese) -> Noto Sans SC -> Any other ttf/otf
    const fontFiles = [
      'LXGWWenKaiScreen-Regular.ttf',
      'NotoSansSC-Regular.otf',
      'NotoSansSC-Regular.ttf'
    ];

    // Try specific files first
    for (const file of fontFiles) {
      const fontPath = path.join(fontDir, file);
      if (fs.existsSync(fontPath)) {
        return TextToSVG.loadSync(fontPath);
      }
    }

    // Scan for any ttf/otf if specific ones not found
    if (fs.existsSync(fontDir)) {
      const files = fs.readdirSync(fontDir);
      const fontFile = files.find(f => f.endsWith('.ttf') || f.endsWith('.otf'));
      if (fontFile) {
        return TextToSVG.loadSync(path.join(fontDir, fontFile));
      }
    }
  } catch (e) {
    console.error('Failed to load font for watermark:', e);
  }
  return null;
}

// Cache loaded fonts to avoid reloading from disk every time
const fontCache: Record<string, TextToSVG> = {};

function getFontInstance(fontFilename?: string): TextToSVG | null {
  const key = fontFilename || 'default';
  if (!fontCache[key]) {
    const instance = loadTextToSVG(fontFilename);
    if (instance) {
      fontCache[key] = instance;
    }
  }
  return fontCache[key] || null;
}

export async function processImageWithWatermark(
  imageBuffer: Buffer,
  configs: WatermarkConfig[]
): Promise<Buffer> {
  if (!configs || configs.length === 0) {
    return imageBuffer
  }

  const mainImage = sharp(imageBuffer)
  const metadata = await mainImage.metadata()

  if (!metadata.width || !metadata.height) {
    throw new Error('Invalid image metadata')
  }

  const { width: mainWidth, height: mainHeight } = metadata
  const compositeOps: sharp.OverlayOptions[] = []

  for (const config of configs) {
    let watermarkBuffer: Buffer
    let shouldRotateWithSharp = false;

    if (config.type === 'text') {
      const fontSize = config.fontSize || 48
      const color = config.color || '#ffffff'
      const rotation = config.rotation || 0
      const text = config.content || ''

      const textToSVG = getFontInstance(config.fontFamily);

      if (textToSVG) {
        // Use text-to-svg (High quality, supports Chinese)
        const attributes = { fill: color, stroke: 'none' };

        // 1. Get metrics
        const options = {
          x: 0,
          y: 0,
          fontSize,
          anchor: 'top' as const,
          attributes
        };
        const metrics = textToSVG.getMetrics(text, options);
        const pathData = textToSVG.getD(text, options);

        // 2. Generate SVG with HUGE padding to avoid ANY clipping during rotation
        // We use 3x max dimension to be absolutely safe
        const maxDim = Math.max(metrics.width, metrics.height);
        const canvasSize = maxDim * 3;

        // Center the text in this huge canvas
        const offsetX = (canvasSize - metrics.width) / 2;
        const offsetY = (canvasSize - metrics.height) / 2;

        const svg = `
          <svg width="${canvasSize}" height="${canvasSize}" viewBox="0 0 ${canvasSize} ${canvasSize}" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(${offsetX}, ${offsetY})">
              <path d="${pathData}" fill="${color}" stroke="none" />
            </g>
          </svg>
        `;

        watermarkBuffer = Buffer.from(svg);
        // Do NOT rely on sharp for rotation. 
        // We will rotate it here if needed, or rely on the huge padding + sharp rotate.
        // But wait, the previous attempt used sharp.rotate() which should expand canvas.
        // Why is it clipping? 
        // Maybe the trim() is too aggressive or the SVG ViewBox is still problematic?

        // Let's try to rotate INSIDE SVG if possible? No, text-to-svg doesn't support easy rotation.
        // Let's stick with sharp rotation but ensure we don't crop prematurely.
        shouldRotateWithSharp = true;
      } else {
        // Fallback: Simple SVG estimation (Old logic)
        // Note: This often fails for Chinese characters on servers without fonts

        // Escape XML characters
        const escapedText = text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;')

        // Simple SVG estimation width/height
        const estimatedWidth = escapedText.length * fontSize * 1.2 // Increased buffer
        const estimatedHeight = fontSize * 1.5

        // Create SVG
        const svg = `
            <svg width="${estimatedWidth}" height="${estimatedHeight}" viewBox="0 0 ${estimatedWidth} ${estimatedHeight}" xmlns="http://www.w3.org/2000/svg">
            <style>
                .text { 
                font-family: sans-serif; 
                font-weight: bold; 
                fill: ${color}; 
                font-size: ${fontSize}px;
                dominant-baseline: middle;
                text-anchor: middle;
                }
            </style>
            <text x="50%" y="50%" class="text" transform="rotate(${rotation}, ${estimatedWidth / 2}, ${estimatedHeight / 2})">${escapedText}</text>
            </svg>
        `
        watermarkBuffer = Buffer.from(svg)
      }
    } else if (config.content.startsWith('data:')) {
      // Handle base64 image
      const base64Data = config.content.split(';base64,').pop()
      if (!base64Data) continue
      watermarkBuffer = Buffer.from(base64Data, 'base64')
    } else {
      // Assuming it's a file path (not supported in this version directly from frontend usually, 
      // but good for extensibility if we allow server-side paths)
      continue
    }

    // Load watermark
    let watermark = sharp(watermarkBuffer)

    // Apply rotation for text-to-svg generated watermarks
    // IMPORTANT: Do NOT use .trim() immediately after rotation. 
    // Sharp's trim() can be aggressive and cut off anti-aliased edges of text.
    // Given we are using a huge canvas, we can resize the whole canvas first? No.
    // 
    // Let's try to NOT trim at all, but just resize based on width?
    // If we don't trim, the watermark will be huge (because of our 3x canvas).
    //
    // Alternative: Use a manual crop instead of trim? Or trim with threshold?
    // Sharp trim threshold default is 10. Let's try a lower threshold or skip trim.

    if (shouldRotateWithSharp && config.rotation) {
      watermark = watermark.rotate(config.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
    }

    // If we created a huge canvas, we MUST trim it to get the bounding box, 
    // otherwise the subsequent resize logic (which relies on width) will shrink our text to microscopic size.
    // Let's use a very low threshold to avoid cutting off faint anti-aliased pixels.
    if (shouldRotateWithSharp) {
      // NOTE: sharp.trim() options signature varies by version.
      // If passing a number (threshold) fails, try passing an object or using default.
      // The error "Expected object for trim but received 1" suggests it wants { threshold: 1 }
      watermark = watermark.trim({ threshold: 1 });
    }

    const watermarkMetadata = await watermark.metadata()

    if (!watermarkMetadata.width || !watermarkMetadata.height) continue

    // 1. Resize watermark
    // Scale relative to the shortest side of the main image to keep proportions reasonable
    const shortestSide = Math.min(mainWidth, mainHeight)
    const targetWidth = Math.round(shortestSide * config.scale)

    watermark = watermark.resize({
      width: targetWidth,
      fit: 'inside'
    })

    // 2. Apply opacity
    if (config.opacity < 1) {
      // Create a solid color image with the desired opacity
      // We use a 1x1 pixel scaled up, or just a raw buffer
      const opacityByte = Math.round(config.opacity * 255)

      // Create a buffer for a 1x1 pixel with (0,0,0, opacity)
      // Note: Color doesn't matter for dest-in, only alpha
      const solidBuffer = Buffer.from([0, 0, 0, opacityByte])

      watermark = watermark.composite([{
        input: solidBuffer,
        raw: {
          width: 1,
          height: 1,
          channels: 4
        },
        tile: true,
        blend: 'dest-in'
      }])
    }

    const resizedWatermarkBuffer = await watermark.toBuffer()
    const resizedMeta = await sharp(resizedWatermarkBuffer).metadata()
    const wWidth = resizedMeta.width!
    const wHeight = resizedMeta.height!

    // 3. Calculate Position
    let top = 0, left = 0
    const isTile = config.position === 'tile'

    if (isTile) {
      // Improved Tiled Logic: Manually tile to support gap
      // If gap is provided, we need to create a larger canvas and paste the watermark repeatedly

      const gapRatio = config.gap !== undefined ? config.gap : 0.5; // Default gap ratio relative to watermark size
      const gapYRatio = config.gapY !== undefined ? config.gapY : gapRatio; // Vertical gap

      const gapX = Math.round(wWidth * gapRatio);
      const gapY = Math.round(wHeight * gapYRatio);

      const tileWidth = wWidth + gapX;
      const tileHeight = wHeight + gapY;

      // We need to cover the whole image.
      // Sharp's tile:true doesn't support gap directly.
      // So we have to construct a pattern or just add many overlays.
      // Adding many overlays might be slow for large images, but it's flexible.

      // Optimization: Create a pattern image that is large enough (e.g. 1024x1024 or full size) and then tile that?
      // Or just loop. For typical manga pages (e.g. 800x1200) and watermark (e.g. 200x50), loop count is manageable (4x24 ~ 100).

      // Let's try to fill the image with watermarks.
      const startY = -Math.round(tileHeight);
      const startX = -Math.round(tileWidth);

      for (let y = startY; y < mainHeight; y += tileHeight) {
        // Stagger rows for better look (brick pattern)? Optional.
        // Let's add simple staggering: every other row shifted by half width
        const xOffset = (Math.floor((y - startY) / tileHeight) % 2 === 0) ? 0 : Math.round(tileWidth / 2);

        for (let x = startX; x < mainWidth; x += tileWidth) {
          const finalX = x + xOffset;

          // Check bounds roughly to avoid adding invisible overlays
          if (finalX + wWidth < 0 || finalX > mainWidth || y + wHeight < 0 || y > mainHeight) continue;

          compositeOps.push({
            input: resizedWatermarkBuffer,
            top: Math.round(y),
            left: Math.round(finalX),
            blend: (config.blend as Blend) || 'over'
          });
        }
      }
    } else {
      switch (config.position) {
        case 'center':
          left = (mainWidth - wWidth) / 2
          top = (mainHeight - wHeight) / 2
          break
        case 'top-left':
          left = 0
          top = 0
          break
        case 'top-right':
          left = mainWidth - wWidth
          top = 0
          break
        case 'bottom-left':
          left = 0
          top = mainHeight - wHeight
          break
        case 'bottom-right':
          left = mainWidth - wWidth
          top = mainHeight - wHeight
          break
        case 'top':
          left = (mainWidth - wWidth) / 2
          top = 0
          break
        case 'bottom':
          left = (mainWidth - wWidth) / 2
          top = mainHeight - wHeight
          break
        case 'left':
          left = 0
          top = (mainHeight - wHeight) / 2
          break
        case 'right':
          left = mainWidth - wWidth
          top = (mainHeight - wHeight) / 2
          break
      }

      // Apply padding (e.g. 2% of min dim)
      const padding = Math.round(Math.min(mainWidth, mainHeight) * 0.02)
      if (config.position.includes('left')) left += padding
      if (config.position.includes('right')) left -= padding
      if (config.position.includes('top')) top += padding
      if (config.position.includes('bottom')) top -= padding

      compositeOps.push({
        input: resizedWatermarkBuffer,
        top: Math.round(top),
        left: Math.round(left),
        blend: (config.blend as Blend) || 'over'
      })
    }
  }

  // 4. Composite
  return mainImage.composite(compositeOps).toBuffer()
}
