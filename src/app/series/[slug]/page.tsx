import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { prisma } from '@/lib/prisma'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { CommentsSection } from '@/components/comments-section'
import { SessionProvider } from 'next-auth/react'
import { Pagination } from '@/components/ui/pagination'
import { isCommentAuthRequired } from '@/lib/site-config'
import { auth } from '@/auth'
import { Crown, Lock } from 'lucide-react'
import { isAfter } from 'date-fns'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}

import { SeriesStats } from '@/components/series-stats'

export default async function SeriesDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const { page } = await searchParams
  const session = await auth()
  
  const currentPage = Number(page) || 1
  const pageSize = 50

  // 并行获取配置和系列基本信息
  const [commentAuthRequired, series] = await Promise.all([
    isCommentAuthRequired(),
    prisma.series.findUnique({
      where: { slug },
      include: {
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { nickname: true, email: true }
            }
          }
        }
      }
    })
  ])

  if (!series) {
    notFound()
  }

  // 检查用户 VIP 状态
  let isVip = false
  if (session?.user?.email) {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { vipExpiresAt: true, role: true }
    })
    if (user) {
      isVip = user.role === 'ADMIN' || (!!user.vipExpiresAt && isAfter(new Date(user.vipExpiresAt), new Date()))
    }
  }

  // 获取分页章节
  const [chapters, totalChapters] = await Promise.all([
    prisma.chapter.findMany({
      where: { seriesId: series.id },
      orderBy: { number: 'desc' },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      include: {
        _count: { select: { pages: true } }
      }
    }),
    prisma.chapter.count({ where: { seriesId: series.id } })
  ])

  const totalPages = Math.ceil(totalChapters / pageSize)

  return (
    <SessionProvider>
      <div className="container mx-auto py-8 px-4">
        <div className="flex flex-col md:flex-row gap-8 mb-12">
          {/* Cover Image */}
          <div className="w-full md:w-1/3 lg:w-1/4 flex-shrink-0">
            <div className="relative aspect-[2/3] rounded-lg overflow-hidden shadow-xl">
              {series.coverUrl ? (
                <Image
                  src={series.coverUrl}
                  alt={series.title}
                  fill
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">暂无封面</div>
              )}
              {series.isVipOnly && (
                <div className="absolute top-2 right-2">
                  <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none gap-1">
                    <Crown className="w-3 h-3 fill-current" /> VIP 专属
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 space-y-4">
            <h1 className="text-4xl font-bold flex items-center gap-3">
              {series.title}
            </h1>
            <div className="flex flex-wrap gap-2">
              <Badge>{series.type === 'scroll' ? '条漫 (韩漫)' : '页漫 (日漫)'}</Badge>
              <Badge variant={series.status === 'completed' ? 'secondary' : 'outline'}>
                {series.status === 'completed' ? '已完结' : '连载中'}
              </Badge>
            </div>
            <div className="text-lg text-muted-foreground">
              作者：<span className="text-foreground">{series.author}</span>
            </div>
            
            <SeriesStats 
              seriesId={series.id} 
              initialViews={series.views} 
              initialLikes={series.likes} 
            />

            <p className="text-muted-foreground leading-relaxed max-w-2xl">
              {series.description}
            </p>

            {/* VIP 提示 */}
            {(series.isVipOnly && !isVip) && (
              <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900 rounded-lg p-4 mt-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-full text-amber-600 dark:text-amber-400">
                    <Crown className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <h3 className="font-bold text-amber-900 dark:text-amber-400">本作品仅限会员观看</h3>
                    <p className="text-sm text-amber-700 dark:text-amber-500">开通会员即可解锁全部章节</p>
                  </div>
                </div>
                <Link href="/profile">
                  <Button className="bg-amber-500 hover:bg-amber-600 text-white">立即开通</Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Chapter List */}
        <div className="flex flex-col lg:flex-row gap-12">
          <div className="flex-1">
            <h2 className="text-2xl font-bold mb-4">章节列表 ({totalChapters})</h2>
            <div className="space-y-2">
              {chapters.map((chapter) => {
                const isChapterLocked = !isVip && (series.isVipOnly || chapter.isVipOnly)
                
                return (
                  <Link 
                    href={isChapterLocked ? '/profile' : `/read/${chapter.id}`} 
                    key={chapter.id} 
                    className={`block group ${isChapterLocked ? 'cursor-not-allowed opacity-80' : ''}`}
                  >
                    <Card className={`transition-colors ${isChapterLocked ? 'bg-muted/30' : 'hover:bg-muted/50'}`}>
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className={`font-semibold text-lg flex items-center gap-2 ${!isChapterLocked && 'group-hover:text-primary'} transition-colors`}>
                            第 {chapter.number} 话 {chapter.title && `- ${chapter.title}`}
                            {(chapter.isVipOnly || series.isVipOnly) && (
                              <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-none gap-1 py-0 h-5">
                                <Crown className="w-3 h-3 fill-current" /> VIP
                              </Badge>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(chapter.publishedAt), 'yyyy年MM月dd日', { locale: zhCN })}
                          </span>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-sm text-muted-foreground">
                            {chapter._count.pages} 页
                          </div>
                          {isChapterLocked && (
                            <Lock className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                )
              })}
              {chapters.length === 0 && (
                <div className="text-muted-foreground py-8">暂无章节</div>
              )}
            </div>

            {/* Pagination */}
            <Pagination 
              currentPage={currentPage} 
              totalPages={totalPages} 
              baseUrl={`/series/${slug}`} 
            />
          </div>

          {/* Series Comments */}
          <div className="w-full lg:w-1/3">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-6">讨论区</h2>
                <CommentsSection
                  seriesId={series.id}
                  initialComments={series.comments.map(c => ({
                    ...c,
                    createdAt: c.createdAt.toISOString(),
                    user: c.user || { nickname: '已注销', email: null }
                  }))}
                  allowAnonymous={!commentAuthRequired}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </SessionProvider>
  )
}
