import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Key for storing presets in SiteConfig
const PRESETS_KEY = 'watermark_presets'

export async function GET() {
  try {
    const config = await prisma.siteConfig.findUnique({
      where: { key: PRESETS_KEY },
    })

    if (!config) {
      return NextResponse.json({ presets: [] })
    }

    try {
      const presets = JSON.parse(config.value)
      return NextResponse.json({ presets })
    } catch (e) {
      return NextResponse.json({ presets: [] })
    }
  } catch (error) {
    console.error('Failed to fetch presets:', error)
    return NextResponse.json({ error: 'Failed to fetch presets' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, config } = body

    if (!name || !config) {
      return NextResponse.json({ error: 'Name and config are required' }, { status: 400 })
    }

    // Get existing presets
    const existingConfig = await prisma.siteConfig.findUnique({
      where: { key: PRESETS_KEY },
    })

    let presets = []
    if (existingConfig) {
      try {
        presets = JSON.parse(existingConfig.value)
      } catch (e) {
        presets = []
      }
    }

    // Add new preset (replace if exists with same name)
    const newPreset = { name, config, updatedAt: new Date().toISOString() }
    const index = presets.findIndex((p: any) => p.name === name)
    if (index !== -1) {
      presets[index] = newPreset
    } else {
      presets.push(newPreset)
    }

    // Save back
    await prisma.siteConfig.upsert({
      where: { key: PRESETS_KEY },
      update: { value: JSON.stringify(presets), updatedAt: new Date() },
      create: { key: PRESETS_KEY, value: JSON.stringify(presets), updatedAt: new Date() },
    })

    return NextResponse.json({ success: true, presets })
  } catch (error) {
    console.error('Failed to save preset:', error)
    return NextResponse.json({ error: 'Failed to save preset' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const name = searchParams.get('name')

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const existingConfig = await prisma.siteConfig.findUnique({
      where: { key: PRESETS_KEY },
    })

    if (!existingConfig) {
      return NextResponse.json({ success: true, presets: [] })
    }

    let presets = []
    try {
      presets = JSON.parse(existingConfig.value)
    } catch (e) {
      return NextResponse.json({ success: true, presets: [] })
    }

    const newPresets = presets.filter((p: any) => p.name !== name)

    await prisma.siteConfig.update({
      where: { key: PRESETS_KEY },
      data: { value: JSON.stringify(newPresets), updatedAt: new Date() },
    })

    return NextResponse.json({ success: true, presets: newPresets })
  } catch (error) {
    console.error('Failed to delete preset:', error)
    return NextResponse.json({ error: 'Failed to delete preset' }, { status: 500 })
  }
}
