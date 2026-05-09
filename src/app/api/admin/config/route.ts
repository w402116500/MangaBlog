import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getSiteConfig, setSiteConfig, CONFIG_KEYS } from '@/lib/site-config'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const commentAuthRequired = await getSiteConfig(CONFIG_KEYS.COMMENT_AUTH_REQUIRED, 'true')
  
  return NextResponse.json({
    [CONFIG_KEYS.COMMENT_AUTH_REQUIRED]: commentAuthRequired
  })
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { key, value } = body

    if (!key || value === undefined) {
      return NextResponse.json({ message: 'Missing key or value' }, { status: 400 })
    }

    await setSiteConfig(key, value)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ message: 'Failed to update config' }, { status: 500 })
  }
}
