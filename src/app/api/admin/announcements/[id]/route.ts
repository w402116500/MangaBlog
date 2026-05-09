import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { id } = await params
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { content, isActive } = body

    const announcement = await prisma.announcement.update({
      where: { id },
      data: { 
        ...(content !== undefined && { content }),
        ...(isActive !== undefined && { isActive })
      }
    })

    return NextResponse.json(announcement)
  } catch (error) {
    return NextResponse.json({ message: 'Failed to update' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { id } = await params
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    await prisma.announcement.delete({
      where: { id }
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ message: 'Failed to delete' }, { status: 500 })
  }
}
