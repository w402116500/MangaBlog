import { prisma } from '@/lib/prisma'
import { ReaderWrapper as Reader } from '@/components/reader-wrapper'
import { CommentsSection } from '@/components/comments-section'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ChevronLeft } from 'lucide-react'
import { SessionProvider } from '@/components/session-provider'
import { isCommentAuthRequired } from '@/lib/site-config'
import { ChapterTracker } from '@/components/chapter-tracker'
import { auth } from '@/auth'
import { isAfter } from 'date-fns'
import { Crown } from 'lucide-react'

// 移除强制动态渲染，启用 ISR (60秒重新验证)
export const revalidate = 60
export const dynamicParams = true // 允许未预生成的路径实时生成

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function ReadPage({ params }: PageProps) {
  const { id } = await params
  const session = await auth()

  const [chapter, commentAuthRequired] = await Promise.all([
    prisma.chapter.findUnique({
      where: { id },
      include: {
        pages: {
          orderBy: { order: 'asc' }
        },
        series: true,
        comments: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: { nickname: true, email: true }
            }
          }
        }
      }
    }),
    isCommentAuthRequired()
  ])

  if (!chapter) {
    notFound()
  }

  // 权限检查
  const isVipContent = chapter.isVipOnly || chapter.series.isVipOnly
  if (isVipContent) {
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

    if (!isVip) {
      return (
        <div className="min-h-screen bg-black flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-lg p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-amber-900/30 text-amber-500 rounded-full flex items-center justify-center mx-auto">
              <Crown className="w-8 h-8 fill-current" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-white">VIP 专属内容</h1>
              <p className="text-gray-400">
                本章节仅限会员观看，请先开通会员。
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Link href="/profile" className="w-full">
                <Button className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold">
                  立即激活会员
                </Button>
              </Link>
              <Link href={`/series/${chapter.series.slug}`} className="w-full">
                <Button variant="outline" className="w-full border-gray-700 text-gray-900 bg-white hover:bg-gray-100 font-bold">
                  返回目录
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )
    }
  }

  // 简单的上下章导航查找
  const prevChapter = await prisma.chapter.findFirst({
    where: {
      seriesId: chapter.seriesId,
      number: { lt: chapter.number }
    },
    orderBy: { number: 'desc' }
  })

  const nextChapter = await prisma.chapter.findFirst({
    where: {
      seriesId: chapter.seriesId,
      number: { gt: chapter.number }
    },
    orderBy: { number: 'asc' }
  })

  return (
    <SessionProvider>
      <ChapterTracker chapterId={chapter.id} />
      <div className="min-h-screen bg-black">
        {/* 顶部导航栏 (阅读时悬浮或在页面顶部) */}
        <div className="fixed top-0 left-0 w-full h-16 bg-gradient-to-b from-black/80 to-transparent z-[60] flex items-center px-4 pointer-events-none">
          <div className="pointer-events-auto">
            <Link href="/">
              <Button variant="ghost" className="text-white hover:bg-white/20 gap-2">
                <ChevronLeft className="h-4 w-4" />
                返回首页
              </Button>
            </Link>
          </div>
          <div className="flex-1 text-center text-white/90 font-medium text-shadow-sm pointer-events-none">
            {chapter.series.title} - 第 {chapter.number} 话
          </div>
          <div className="w-[100px]"></div>
        </div>

        {/* 核心阅读器 */}
        <Reader
          pages={chapter.pages}
          seriesId={chapter.seriesId}
          defaultMode={chapter.series.type === 'scroll' ? 'scroll' : 'page'}
        >
          {/* 底部导航 (作为 Reader 的子元素，由 Reader 决定渲染位置) */}
          <div className="relative z-10 bg-gray-900 py-12 text-center space-y-8">
            <div className="flex justify-center gap-4">
              {prevChapter ? (
                <Link href={`/read/${prevChapter.id}`}>
                  <Button variant="outline" className="min-w-[120px]">上一话</Button>
                </Link>
              ) : (
                <Button variant="outline" disabled className="min-w-[120px]">没有上一话了</Button>
              )}

              {nextChapter ? (
                <Link href={`/read/${nextChapter.id}`}>
                  <Button className="min-w-[120px]">下一话</Button>
                </Link>
              ) : (
                <Button disabled className="min-w-[120px]">已是最新话</Button>
              )}
            </div>

            <div className="max-w-2xl mx-auto px-4 text-left text-gray-400 pb-10 border-b border-gray-800">
              <h3 className="text-lg font-bold text-white mb-4">译者后记</h3>
              <div className="prose prose-invert">
                {chapter.content || "感谢阅读！"}
              </div>
            </div>

            {/* 评论区 */}
            <div className="max-w-2xl mx-auto px-4 text-left pt-8">
              <CommentsSection
                chapterId={chapter.id}
                initialComments={chapter.comments.map(c => ({
                  ...c,
                  createdAt: c.createdAt.toISOString(),
                  user: c.user || { nickname: '已注销', email: null }
                }))}
                variant="dark"
                allowAnonymous={!commentAuthRequired}
              />
            </div>
          </div>
        </Reader>
      </div>
    </SessionProvider>
  )
}
