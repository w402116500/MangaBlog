import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import fs from 'fs-extra'
import path from 'path'
import { processImageWithWatermark } from '@/lib/watermark'
import { WatermarkConfig } from '@/types/watermark'
import { resolveUploadPath } from '@/lib/upload-paths'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { sourcePath, seriesId, watermarks } = body as {
      sourcePath: string;
      seriesId: string;
      watermarks?: WatermarkConfig[]
    }

    if (!sourcePath || !seriesId) {
      return NextResponse.json({ message: 'Missing parameters' }, { status: 400 })
    }

    // 1. 验证系列是否存在
    const series = await prisma.series.findUnique({
      where: { id: seriesId }
    })

    if (!series) {
      return NextResponse.json({ message: 'Series not found' }, { status: 404 })
    }

    // 2. 验证源路径
    if (!await fs.pathExists(sourcePath)) {
      return NextResponse.json({ message: 'Path does not exist' }, { status: 400 })
    }

    // 3. 扫描目录
    const items = await fs.readdir(sourcePath)
    const chapterFolders = []
    // 匹配 "chapter-数字" 或 "数字" 结尾，支持小数 (例如 44.1)
    const FOLDER_REGEX = /(?:chapter-)?(\d+(?:\.\d+)?)$/i

    for (const item of items) {
      const fullPath = path.join(sourcePath, item)
      const stat = await fs.stat(fullPath)

      if (stat.isDirectory()) {
        const match = item.match(FOLDER_REGEX)
        if (match) {
          chapterFolders.push({
            path: fullPath,
            number: parseFloat(match[1]),
            name: item
          })
        }
      }
    }

    if (chapterFolders.length === 0) {
      return NextResponse.json({ message: 'No chapter folders found' }, { status: 400 })
    }

    // 4. 处理导入 (记录日志)
    const logs: string[] = []
    let successCount = 0

    for (const folder of chapterFolders) {
      // 检查章节是否存在
      const existing = await prisma.chapter.findFirst({
        where: { seriesId, number: folder.number }
      })

      if (existing) {
        logs.push(`跳过第 ${folder.number} 话 (已存在)`)
        continue
      }

      // 扫描图片
      const files = await fs.readdir(folder.path)
      const images = files.filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f))

      if (images.length === 0) {
        logs.push(`警告: 第 ${folder.number} 话没有图片，跳过`)
        continue
      }

      // 排序
      images.sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)?.[0] || '0')
        const numB = parseInt(b.match(/\d+/)?.[0] || '0')
        return numA - numB
      })

      // 复制文件
      const targetDir = resolveUploadPath('series', series.slug, `chapter-${folder.number}`)
      await fs.ensureDir(targetDir)

      const pagesData = []
      for (let i = 0; i < images.length; i++) {
        const ext = path.extname(images[i])
        const newFileName = `${String(i + 1).padStart(3, '0')}${ext}`
        const sourceFilePath = path.join(folder.path, images[i])
        const targetFilePath = path.join(targetDir, newFileName)

        // 如果有水印，处理后保存；否则直接复制
        if (watermarks && watermarks.length > 0) {
          try {
            let buffer: Buffer = await fs.readFile(sourceFilePath)
            const processedBuffer = await processImageWithWatermark(buffer, watermarks)
            // 确保写回的是 Buffer
            await fs.writeFile(targetFilePath, Buffer.from(processedBuffer))
          } catch (err) {
            console.error(`Error processing watermark for ${images[i]}:`, err)
            // Fallback to copy
            await fs.copy(sourceFilePath, targetFilePath)
          }
        } else {
          await fs.copy(sourceFilePath, targetFilePath)
        }

        pagesData.push({
          url: `/uploads/series/${series.slug}/chapter-${folder.number}/${newFileName}`,
          order: i
        })
      }

      // 入库
      await prisma.chapter.create({
        data: {
          seriesId,
          number: folder.number,
          title: `第 ${folder.number} 话`,
          pages: {
            create: pagesData
          }
        }
      })

      logs.push(`成功导入: 第 ${folder.number} 话 (${images.length} 页)`)
      successCount++
    }

    return NextResponse.json({
      success: true,
      imported: successCount,
      totalFound: chapterFolders.length,
      logs
    })

  } catch (error: any) {
    console.error('Import failed:', error)
    return NextResponse.json({ message: error.message || 'Internal Error' }, { status: 500 })
  }
}
