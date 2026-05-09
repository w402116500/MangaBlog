export interface WatermarkConfig {
  type: 'image' | 'text'
  content: string // base64 for image, text content for text
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'top' | 'bottom' | 'left' | 'right' | 'tile'
  opacity: number // 0-1
  scale: number // 0-1 (for text, this controls font size relative to image width)
  blend?: 'over' | 'multiply' | 'add' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'colour-dodge' | 'colour-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion'

  // Text specific
  color?: string // hex
  fontSize?: number // base font size before scale
  rotation?: number // degrees
  fontFamily?: string // font filename in public/fonts/

  // Tiled specific
  gap?: number // spacing between tiled watermarks (ratio of width, e.g. 1.0)
  gapY?: number // vertical spacing (ratio of height, e.g. 1.0). If not set, defaults to gap
}
