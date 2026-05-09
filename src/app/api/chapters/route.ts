import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'

const chapterSchema = z.object({
  seriesSlug: z.string().min(1),
  number: z.number(),
  title: z.string().optional(),
  content: z.string().optional(),
  pages: z.array(z.string()).min(1), // 图片 URL 数组
  isVipOnly: z.boolean().default(false),
})

// POST /api/chapters - 创建章节
export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { seriesSlug, number, title, content, pages, isVipOnly } = chapterSchema.parse(body)

    // 查找系列
    const series = await prisma.series.findUnique({ where: { slug: seriesSlug } })
    if (!series) {
      return NextResponse.json({ message: 'Series not found' }, { status: 404 })
    }

    // 创建章节
    const chapter = await prisma.chapter.create({
      data: {
        seriesId: series.id,
        number,
        title,
        content,
        coverUrl: pages[0], // 默认第一张图为封面
        isVipOnly,
        pages: {
          create: pages.map((url, index) => ({
            url,
            order: index + 1
          }))
        }
      }
    })

    // 清除缓存，确保首页和详情页立即更新
    revalidatePath('/') // 首页最近更新
    revalidatePath('/series') // 书架列表
    revalidatePath(`/series/${seriesSlug}`) // 该漫画的详情页

    return NextResponse.json(chapter, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors[0].message }, { status: 400 })
    }
    return NextResponse.json({ message: 'Create chapter failed' }, { status: 500 })
  }
}
