import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { rm } from 'fs/promises'
import { dirname } from 'path'
import { getUploadsRoot, resolvePublicUploadUrl } from '@/lib/upload-paths'

export const runtime = 'nodejs'

// POST /api/chapters/batch-delete
export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { ids } = await request.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: 'No IDs provided' }, { status: 400 })
    }

    // 1. 获取所有要删除的章节信息（为了清理文件）
    const chapters = await prisma.chapter.findMany({
      where: { id: { in: ids } },
      include: { pages: true }
    })

    if (chapters.length === 0) {
      return NextResponse.json({ message: 'No chapters found' }, { status: 404 })
    }

    // 2. 数据库批量删除
    await prisma.chapter.deleteMany({
      where: { id: { in: ids } }
    })

    // 3. 文件清理
    await Promise.allSettled(chapters.map(async (chapter) => {
      try {
        if (chapter.pages.length > 0) {
          const firstPageUrl = chapter.pages[0].url
          const absolutePath = resolvePublicUploadUrl(firstPageUrl)
          if (absolutePath) {
            const directory = dirname(absolutePath)
            if (directory !== getUploadsRoot() && directory.includes('chapter-')) {
              await rm(directory, { recursive: true, force: true })
            }
          }
        }
      } catch (err) {
        console.error(`Failed to cleanup files for chapter ${chapter.id}:`, err)
      }
    }))

    return NextResponse.json({ 
      message: 'Batch delete successful', 
      count: chapters.length 
    })

  } catch (error) {
    console.error('Batch delete error:', error)
    return NextResponse.json({ message: 'Batch delete failed' }, { status: 500 })
  }
}
