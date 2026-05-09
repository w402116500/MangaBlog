import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

export async function GET() {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const [
      seriesCount, 
      chapterCount, 
      userCount, 
      commentCount, 
      recentChapters, 
      recentComments,
      mostViewedSeries,
      mostViewedChapters,
      totalViewsAggregate
    ] = await Promise.all([
      prisma.series.count(),
      prisma.chapter.count(),
      prisma.user.count(),
      prisma.comment.count(),
      prisma.chapter.findMany({
        take: 5,
        orderBy: { publishedAt: 'desc' },
        include: { series: { select: { title: true } } }
      }),
      prisma.comment.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { nickname: true, email: true } },
          chapter: {
            select: {
              number: true,
              series: { select: { title: true } }
            }
          },
          series: { select: { title: true } }
        }
      }),
      // New Stats
      prisma.series.findMany({
        take: 5,
        orderBy: { views: 'desc' },
        select: { id: true, title: true, views: true, likes: true }
      }),
      prisma.chapter.findMany({
        take: 5,
        orderBy: { views: 'desc' },
        include: { series: { select: { title: true } } }
      }),
      prisma.series.aggregate({
        _sum: { views: true }
      })
    ])

    return NextResponse.json({
      counts: {
        series: seriesCount,
        chapters: chapterCount,
        users: userCount,
        comments: commentCount,
        totalViews: totalViewsAggregate._sum.views || 0
      },
      recentChapters,
      recentComments,
      mostViewedSeries,
      mostViewedChapters
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: 'Failed to fetch stats' }, { status: 500 })
  }
}
