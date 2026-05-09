import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { rm } from 'fs/promises'
import { dirname } from 'path'
import { getUploadsRoot, resolvePublicUploadUrl } from '@/lib/upload-paths'

export const runtime = 'nodejs'

// DELETE /api/chapters/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    
    // 1. 获取章节信息，以便删除文件
    const chapter = await prisma.chapter.findUnique({
      where: { id },
      include: { pages: true }
    })

    if (!chapter) {
      return NextResponse.json({ message: 'Chapter not found' }, { status: 404 })
    }

    // 2. 数据库删除 (由于 Cascade，Pages 也会被删除)
    await prisma.chapter.delete({ where: { id } })

    // 3. 删除文件系统中的文件
    try {
      if (chapter.pages.length > 0) {
        // 假设所有页面都在同一个文件夹下，取第一页的路径
        const firstPageUrl = chapter.pages[0].url
        
        const absolutePath = resolvePublicUploadUrl(firstPageUrl)
        if (absolutePath) {
          const directory = dirname(absolutePath)

          if (directory !== getUploadsRoot()) {
            await rm(directory, { recursive: true, force: true })
          }
        }
      }
    } catch (fileError) {
      console.error('Failed to delete chapter files:', fileError)
      // 文件删除失败不应该阻断 API 响应，因为数据库记录已删除
    }

    return NextResponse.json({ message: 'Deleted successfully' })
  } catch (error) {
    return NextResponse.json({ message: 'Delete failed' }, { status: 500 })
  }
}

// PUT /api/chapters/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { title, number, isVipOnly } = body

    const updatedChapter = await prisma.chapter.update({
      where: { id },
      data: {
        title,
        number: parseFloat(number),
        isVipOnly,
      },
    })

    return NextResponse.json(updatedChapter)
  } catch (error) {
    console.error('Update chapter error:', error)
    return NextResponse.json({ message: 'Update failed' }, { status: 500 })
  }
}
