import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.AUTH_URL || 'https://mangablog.cn'

  // 1. 静态页面
  const staticRoutes = [
    '',
    '/series',
    '/guestbook',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1 : 0.8,
  }))

  // 2. 获取所有作品 (Series)
  const series = await prisma.series.findMany({
    select: {
      slug: true,
      updatedAt: true,
    },
  })

  const seriesRoutes = series.map((item) => ({
    url: `${baseUrl}/series/${item.slug}`,
    lastModified: item.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  // 3. 获取所有章节 (Chapters)
  // 为了性能，只取最近的 1000 个章节，或者分批处理
  // 这里暂时取全部，如果数据量特别大(几万章)，可能需要优化
  const chapters = await prisma.chapter.findMany({
    select: {
      id: true,
      publishedAt: true,
    },
    orderBy: {
      publishedAt: 'desc',
    },
    take: 5000, // 限制最大条数防止超时
  })

  const chapterRoutes = chapters.map((item) => ({
    url: `${baseUrl}/read/${item.id}`,
    lastModified: item.publishedAt,
    changeFrequency: 'monthly' as const, // 章节内容发布后通常不改
    priority: 0.6,
  }))

  return [...staticRoutes, ...seriesRoutes, ...chapterRoutes]
}
