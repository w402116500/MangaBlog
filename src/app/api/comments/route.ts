import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { z } from 'zod'
import { isCommentAuthRequired } from '@/lib/site-config'
import { revalidatePath } from 'next/cache'

const commentSchema = z.object({
  content: z.string().min(1, "评论内容不能为空").max(500, "评论太长了"),
  chapterId: z.string().optional().nullable(),
  seriesId: z.string().optional().nullable(),
  // guestbook 不需要关联 id
})

// GET /api/comments - 获取评论列表 (支持后台管理和公开查询)
export async function GET(request: NextRequest) {
  const session = await auth()
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const type = searchParams.get('type') // 'chapter' | 'series' | 'guestbook' | undefined
  const chapterId = searchParams.get('chapterId')
  const seriesId = searchParams.get('seriesId')
  const seriesTitle = searchParams.get('seriesTitle')
  const chapterNumber = searchParams.get('chapterNumber')
  const keyword = searchParams.get('keyword')
  const scope = searchParams.get('scope') // 'guestbook'  

  const skip = (page - 1) * limit

  // 权限校验逻辑：
  // 1. 如果有 chapterId 或 seriesId 或 scope=guestbook，视为公开查询，允许匿名访问
  // 2. 否则视为后台管理查询，必须是 ADMIN
  const isPublicQuery = !!(chapterId || seriesId || scope === 'guestbook')

  if (!isPublicQuery) {
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }
  }

  // 构建过滤条件
  const where: any = { AND: [] }

  if (scope === 'guestbook') {
    // 留言板模式：两个 ID 都为空
    where.chapterId = null
    where.seriesId = null
  } else if (chapterId) {
    where.chapterId = chapterId
  } else if (seriesId) {
    where.seriesId = seriesId
  } else {
    // 后台筛选逻辑
    if (type === 'chapter') {
      where.chapterId = { not: null }
    } else if (type === 'series') {
      where.seriesId = { not: null }
    } else if (type === 'guestbook') {
      where.chapterId = null
      where.seriesId = null
    }

    // 新增：根据作品名和章节号筛选
    if (seriesTitle) {
      where.AND.push({
        OR: [
          { series: { title: { contains: seriesTitle } } }, // 直接评论在作品下
          { chapter: { series: { title: { contains: seriesTitle } } } } // 评论在章节下
        ]
      })
    }

    if (chapterNumber) {
      // 确保只在查找章节评论时生效
      const num = parseFloat(chapterNumber)
      if (!isNaN(num)) {
        where.AND.push({
          chapter: {
            number: num
          }
        })
      }
    }

    // 新增：关键词模糊查询 (评论内容 / 用户昵称)
    if (keyword) {
      where.AND.push({
        OR: [
          { content: { contains: keyword } },
          { user: { nickname: { contains: keyword } } },
          { nickname: { contains: keyword } } // 匿名评论的昵称字段
        ]
      })
    }
  }

  // 如果 AND 数组为空，删除它以免 Prisma 报错（虽然空 AND 通常是安全的，但清理一下更好）
  if (where.AND.length === 0) {
    delete where.AND
  }

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { nickname: true, email: true } },
        chapter: { select: { id: true, number: true, series: { select: { title: true } } } },
        series: { select: { slug: true, title: true } }
      }
    }),
    prisma.comment.count({ where })
  ])

  return NextResponse.json({ comments, total, pages: Math.ceil(total / limit) })
}

// POST /api/comments - 发表评论
export async function POST(request: NextRequest) {
  const session = await auth()
  const authRequired = await isCommentAuthRequired()

  if (authRequired && !session?.user) {
    return NextResponse.json({ message: '请先登录' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { content, chapterId, seriesId } = commentSchema.parse(body)

    const comment = await prisma.comment.create({
      data: {
        content,
        chapterId, // 可以是 undefined
        seriesId,  // 可以是 undefined
        userId: session?.user?.id || null,
      },
      include: {
        user: {
          select: { nickname: true, email: true }
        }
      }
    })

    // 触发重验证，确保留言板等页面能即时显示最新内容
    if (!chapterId && !seriesId) {
      revalidatePath('/guestbook')
    } else if (seriesId) {
      revalidatePath(`/series/${seriesId}`)
    } else if (chapterId) {
      // 章节详情页也是需要更新的，假设路由是 /read/[id]
      revalidatePath(`/read/${chapterId}`)
    }

    return NextResponse.json(comment, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors[0].message }, { status: 400 })
    }
    return NextResponse.json({ message: '发表评论失败' }, { status: 500 })
  }
}
