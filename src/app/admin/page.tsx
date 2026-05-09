'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSession } from 'next-auth/react'
import { Book, Upload, Users, MessageSquare, Eye } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface DashboardStats {
  counts: {
    series: number
    chapters: number
    users: number
    comments: number
    totalViews: number
  }
  recentChapters: Array<{
    id: string
    title: string | null
    number: number
    publishedAt: string
    series: { title: string }
  }>
  recentComments: Array<{
    id: string
    content: string
    createdAt: string
    nickname: string
    user: { nickname: string | null; email: string | null } | null
    chapter?: { number: number; series: { title: string } }
    series?: { title: string }
  }>
  mostViewedSeries: Array<{
    id: string
    title: string
    views: number
    likes: number
  }>
  mostViewedChapters: Array<{
    id: string
    number: number
    views: number
    series: { title: string }
  }>
}

export default function AdminDashboard() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [stats, setStats] = useState<DashboardStats | null>(null)

  useEffect(() => {
    if (status === 'loading') return
    if (!session || session.user?.role !== 'ADMIN') {
      router.push('/')
    } else {
      // Load stats
      fetch('/api/admin/stats')
        .then(res => res.json())
        .then(data => setStats(data))
    }
  }, [session, status, router])

  if (status === 'loading' || !session) {
    return <div>Loading...</div>
  }

  const statItems = [
    { label: '总作品数', value: stats?.counts.series ?? '...', icon: Book, href: '/admin/series' },
    { label: '总章节数', value: stats?.counts.chapters ?? '...', icon: Upload, href: '/admin/series' },
    { label: '总浏览', value: stats?.counts.totalViews?.toLocaleString() ?? '...', icon: Eye, href: '#' },
    { label: '总用户', value: stats?.counts.users ?? '...', icon: Users, href: '#' },
    { label: '总评论', value: stats?.counts.comments ?? '...', icon: MessageSquare, href: '#' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">仪表盘</h2>
        <p className="text-muted-foreground">欢迎回来，管理员。</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {statItems.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.label} href={item.href}>
              <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {item.label}
                  </CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{item.value}</div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* New Stats Section: Popular Content */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>热门作品 (Top 5)</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.mostViewedSeries?.length ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="space-y-4">
                {stats.mostViewedSeries.map((series, i) => (
                  <div key={series.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold ${i < 3 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {i + 1}
                      </span>
                      <span className="font-medium text-sm">{series.title}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{series.views.toLocaleString()} 浏览</span>
                      <span>{series.likes.toLocaleString()} 点赞</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>热门章节 (Top 5)</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.mostViewedChapters?.length ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="space-y-4">
                {stats.mostViewedChapters.map((chapter, i) => (
                  <div key={chapter.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 flex items-center justify-center rounded-full text-xs font-bold ${i < 3 ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-medium text-sm">{chapter.series.title}</p>
                        <p className="text-xs text-muted-foreground">第 {chapter.number} 话</p>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {chapter.views.toLocaleString()} 浏览
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>最近更新</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recentChapters.length ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="space-y-4">
                {stats.recentChapters.map(chapter => (
                  <div key={chapter.id} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium text-sm">{chapter.series.title}</p>
                      <p className="text-xs text-muted-foreground">第 {chapter.number} 话 {chapter.title ? `- ${chapter.title}` : ''}</p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(chapter.publishedAt), { addSuffix: true, locale: zhCN })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>最新评论</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recentComments.length ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="space-y-4">
                {stats.recentComments.map(comment => (
                  <div key={comment.id} className="space-y-1 border-b pb-2 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {comment.user?.nickname || comment.nickname || '匿名'}
                      </span>
                      <span className="text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: zhCN })}
                      </span>
                    </div>
                    <p className="text-sm line-clamp-2">{comment.content}</p>
                    <p className="text-xs text-muted-foreground">
                      {comment.chapter ? (
                        <>于 {comment.chapter.series.title} - 第 {comment.chapter.number} 话</>
                      ) : comment.series ? (
                        <>于 {comment.series.title} (作品留言)</>
                      ) : (
                        <>未知来源</>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
