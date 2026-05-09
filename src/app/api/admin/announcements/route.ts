import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { z } from 'zod'

const announcementSchema = z.object({
  content: z.string().min(1, "内容不能为空"),
  image: z.string().optional(),
  isActive: z.boolean().default(true),
})

export async function GET(request: NextRequest) {
  // Admin only check is handled in middleware/page usually, but good to have here too
  // However, frontend might need this? No, frontend uses public API or server component.
  // This is admin API.
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: 'desc' }
  })

  return NextResponse.json(announcements)
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    // Manual parsing to handle optional image which zod might strip if not careful or if passed as null
    const { content, isActive, image } = body
    
    if (!content) {
      return NextResponse.json({ message: 'Content is required' }, { status: 400 })
    }

    const announcement = await prisma.announcement.create({
      data: { 
        content, 
        isActive: isActive ?? true,
        image: image || null
      }
    })

    return NextResponse.json(announcement)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: 'Internal Error' }, { status: 500 })
  }
}
