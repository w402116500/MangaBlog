import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export async function GET() {
  try {
    const fontDir = path.join(process.cwd(), 'public/fonts');
    
    if (!fs.existsSync(fontDir)) {
      return NextResponse.json({ fonts: [] })
    }

    const files = fs.readdirSync(fontDir);
    // Filter for font files
    const fonts = files.filter(f => 
      f.toLowerCase().endsWith('.ttf') || 
      f.toLowerCase().endsWith('.otf') || 
      f.toLowerCase().endsWith('.woff') ||
      f.toLowerCase().endsWith('.woff2')
    );

    return NextResponse.json({ fonts })
  } catch (error) {
    console.error('Failed to list fonts:', error)
    return NextResponse.json({ error: 'Failed to list fonts' }, { status: 500 })
  }
}
