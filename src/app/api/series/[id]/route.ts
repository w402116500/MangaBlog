import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { z } from 'zod'
import { rm } from 'fs/promises'
import { resolveUploadPath } from '@/lib/upload-paths'

export const runtime = 'nodejs'

const seriesUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  coverUrl: z.string().optional(),
  author: z.string().optional(),
  status: z.enum(["ongoing", "completed"]).optional(),
  type: z.enum(["page", "scroll"]).optional(),
  isVipOnly: z.boolean().optional(),
})

interface RouteContext {
  params: Promise<{ id: string }>
}

// PUT /api/series/[id] - 更新系列
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const data = seriesUpdateSchema.parse(body)

    const series = await prisma.series.update({
      where: { id },
      data
    })
    return NextResponse.json(series)
  } catch (error) {
    return NextResponse.json({ message: 'Update failed' }, { status: 500 })
  }
}

// DELETE /api/series/[id] - 删除系列
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    // 显式级联删除：先删章节，再删系列
    // 虽然 schema 中可能有 Cascade，但显式处理更安全且易于调试
    const series = await prisma.series.findUnique({
      where: { id },
      select: { slug: true }
    })

    if (!series) {
      return NextResponse.json({ message: 'Series not found' }, { status: 404 })
    }

    // 尝试删除文件系统中的资源
    try {
      await rm(resolveUploadPath('series', series.slug), { recursive: true, force: true })
    } catch (fileError) {
      console.error('Failed to clean up series files:', fileError)
    }

    await prisma.chapter.deleteMany({ where: { seriesId: id } })
    await prisma.series.delete({ where: { id } })
    return NextResponse.json({ message: 'Deleted successfully' })
  } catch (error) {
    console.error('Delete series error:', error)
    return NextResponse.json({ message: 'Delete failed' }, { status: 500 })
  }
}
