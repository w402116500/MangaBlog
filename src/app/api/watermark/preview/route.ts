import { NextRequest, NextResponse } from 'next/server'
import { processImageWithWatermark } from '@/lib/watermark'
import { WatermarkConfig } from '@/types/watermark'
import sharp from 'sharp'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('image') as File
    const watermarksJson = formData.get('watermarks') as string
    
    if (!file || !watermarksJson) {
      return NextResponse.json({ message: 'Missing image or config' }, { status: 400 })
    }

    const watermarks = JSON.parse(watermarksJson) as WatermarkConfig[]
    
    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer()
    let buffer: Buffer = Buffer.from(arrayBuffer)

    // Resize main image for preview to improve performance
    // Limit to 800px width
    buffer = await sharp(buffer)
      .resize(800, null, { fit: 'inside', withoutEnlargement: true })
      .toBuffer()

    // Process watermark
    const processedBuffer = await processImageWithWatermark(buffer, watermarks)

    // Return as base64 data URI
    const base64 = `data:image/jpeg;base64,${processedBuffer.toString('base64')}`
    
    return NextResponse.json({ preview: base64 })
  } catch (error) {
    console.error('Preview generation failed:', error)
    return NextResponse.json({ message: 'Failed to generate preview' }, { status: 500 })
  }
}
