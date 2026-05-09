import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { writeFile, mkdir } from 'fs/promises'
import { processImageWithWatermark } from '@/lib/watermark'
import { WatermarkConfig } from '@/types/watermark'
import { resolveUploadPath, sanitizeUploadFilename, sanitizeUploadFolder } from '@/lib/upload-paths'

export const runtime = 'nodejs'

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
) {
  const results = new Array<R>(items.length)
  let nextIndex = 0

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex++
      results[index] = await mapper(items[index], index)
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker))
  return results
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const files = formData.getAll('file') as File[]
    const folder = formData.get('folder') as string || 'default'
    const watermarksJson = formData.get('watermarks') as string
    let watermarks: WatermarkConfig[] = []

    if (watermarksJson) {
      try {
        watermarks = JSON.parse(watermarksJson)
      } catch (e) {
        console.error('Invalid watermarks JSON', e)
      }
    }

    if (files.length === 0) {
      return NextResponse.json({ message: 'No files uploaded' }, { status: 400 })
    }

    const safeFolder = sanitizeUploadFolder(folder)
    const uploadDir = resolveUploadPath(safeFolder)

    await mkdir(uploadDir, { recursive: true })

    const urls = await mapWithConcurrency(files, 3, async (file) => {
      let buffer: Buffer = Buffer.from(await file.arrayBuffer())
      const filename = sanitizeUploadFilename(file.name)
      const filepath = resolveUploadPath(safeFolder, filename)

      if (watermarks.length > 0 && file.type.startsWith('image/')) {
        try {
          const processedBuffer = await processImageWithWatermark(buffer, watermarks);
          buffer = Buffer.from(processedBuffer);
        } catch (error) {
          console.error(`Failed to apply watermark to ${filename}:`, error)
          // Continue saving original image even if watermark fails
        }
      }

      await writeFile(filepath, buffer)
      return `/uploads/${safeFolder}/${filename}`
    })

    return NextResponse.json({ urls })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ message: 'Upload failed' }, { status: 500 })
  }
}
