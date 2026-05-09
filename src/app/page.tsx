import Link from 'next/link'
import Image from 'next/image'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { MessageSquare, BookOpen, Clock, LogIn, LogOut, User, Megaphone, ChevronRight, Menu, Eye, Crown } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { prisma } from '@/lib/prisma'
import { auth, signOut } from '@/auth'
import { ModeToggle } from '@/components/mode-toggle'

import { AnnouncementList } from '@/components/announcement-list'

// 启用 ISR (60秒重新验证)，移除强制动态渲染
export const revalidate = 60

async function getFeed() {
  const chapters = await prisma.chapter.findMany({
    orderBy: {
      publishedAt: 'desc',
    },
    take: 12, // 增加获取数量以填充更多分区
    include: {
      series: true,
      _count: {
        select: { comments: true }
      }
    }
  })
  return chapters
}

async function getPopularSeries() {
  // 按浏览量排序获取热门推荐
  return await prisma.series.findMany({
    take: 5,
    orderBy: { views: 'desc' },
    include: {
      _count: { select: { chapters: true } }
    }
  })
}

async function getAnnouncements() {
  return await prisma.announcement.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' }
  })
}

export default async function Home() {
  const [feed, announcements, popularSeries] = await Promise.all([
    getFeed(),
    getAnnouncements(),
    getPopularSeries()
  ])
  const session = await auth()
  const isAdmin = session?.user?.role === 'ADMIN'

  // 提取最新的 3 个章节作为轮播图 (如果有封面)
  const heroSlides = feed.filter(c => c.coverUrl).slice(0, 5)

  return (
    <div className="min-h-screen bg-background transition-colors">
      <header className="sticky top-0 z-10 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold text-xl">
            <BookOpen className="h-6 w-6 text-primary" />
            <span className="bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">MangaBlog</span>
          </div>

          <div className="flex items-center gap-4 md:gap-6">
            <nav className="hidden md:flex gap-6 text-sm font-medium">
              <Link href="/" className="text-foreground/80 hover:text-primary transition-colors">首页</Link>
              <Link href="/series" className="text-foreground/60 hover:text-primary transition-colors">全部漫画</Link>
              <Link href="/profile" className="text-foreground/60 hover:text-primary transition-colors">用户中心</Link>
              <Link href="/guestbook" className="text-foreground/60 hover:text-primary transition-colors">留言板</Link>
              {isAdmin && (
                <Link href="/admin" className="text-foreground/60 hover:text-primary transition-colors">后台管理</Link>
              )}
            </nav>

            <div className="flex items-center gap-2">
              <ModeToggle />

              {/* 移动端菜单 */}
              <div className="md:hidden">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href="/" className="w-full">首页</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/series" className="w-full">全部漫画</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="w-full">用户中心</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/guestbook" className="w-full">留言板</Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href="/admin" className="w-full">后台管理</Link>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {session ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Avatar className="h-8 w-8 cursor-pointer hover:opacity-80 transition-opacity ring-2 ring-primary/10">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {session.user?.email?.[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="text-muted-foreground font-medium" disabled>
                      {session.user?.email}
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="w-full flex items-center gap-2 cursor-pointer">
                        <User className="h-4 w-4" />
                        用户中心
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <form action={async () => {
                      'use server'
                      await signOut()
                    }}>
                      <DropdownMenuItem asChild>
                        <button className="w-full flex items-center gap-2 text-red-500 cursor-pointer">
                          <LogOut className="h-4 w-4" />
                          退出登录
                        </button>
                      </DropdownMenuItem>
                    </form>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link href="/login">
                  <Button size="sm" className="gap-2">
                    <LogIn className="h-4 w-4" />
                    登录
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto py-6 px-4 space-y-10">

        {/* 顶部区域：轮播图 + 公告 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧轮播图 (占 2/3) */}
          <div className="lg:col-span-2">
            {heroSlides.length > 0 ? (
              <Carousel className="w-full" opts={{ loop: true }}>
                <CarouselContent>
                  {heroSlides.map((chapter) => (
                    <CarouselItem key={chapter.id}>
                      <Link href={`/read/${chapter.id}`}>
                        <div className="relative aspect-[16/9] md:aspect-[21/9] w-full overflow-hidden rounded-xl border bg-muted group">
                          <Image
                            src={chapter.coverUrl!}
                            alt={chapter.title || ''}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                            priority
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <div className="absolute bottom-0 left-0 p-6 text-white space-y-2">
                            <div className="flex gap-2 mb-2">
                              <Badge className="bg-primary text-primary-foreground border-none">
                                最新更新
                              </Badge>
                              {(chapter.isVipOnly || chapter.series.isVipOnly) && (
                                <Badge className="bg-amber-500 text-white border-none gap-1">
                                  <Crown className="w-3 h-3" /> VIP
                                </Badge>
                              )}
                            </div>
                            <h2 className="text-2xl md:text-3xl font-bold line-clamp-1">{chapter.series.title}</h2>
                            <p className="text-white/80 line-clamp-1 text-sm md:text-base">
                              {chapter.title || `第 ${chapter.number} 话`}
                            </p>
                          </div>
                        </div>
                      </Link>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="left-4" />
                <CarouselNext className="right-4" />
              </Carousel>
            ) : (
              <div className="aspect-[21/9] w-full bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                暂无推荐内容
              </div>
            )}
          </div>

          {/* 右侧公告栏 (占 1/3) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-primary" />
                最新公告
              </h3>
            </div>
            <Card className="max-h-[500px] h-auto overflow-hidden border-none shadow-none bg-muted/30">
              <div className="p-4 space-y-4 h-full overflow-y-auto custom-scrollbar">
                <AnnouncementList 
                  announcements={announcements.map(a => ({
                    ...a,
                    createdAt: a.createdAt.toISOString()
                  }))} 
                />
              </div>
            </Card>
          </div>
        </div>

        {/* 热门推荐 (网格布局) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">热门推荐</h2>
            <Link href="/series" className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
              查看全部 <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {popularSeries.map(series => (
              <Link key={series.id} href={`/series/${series.slug}`} className="group space-y-2">
                <div className="aspect-[3/4] relative overflow-hidden rounded-lg border bg-muted shadow-sm transition-all group-hover:shadow-md">
                  {series.coverUrl ? (
                    <Image
                      src={series.coverUrl}
                      alt={series.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted">
                      <BookOpen className="h-8 w-8 opacity-20" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge variant="secondary" className="text-xs font-normal bg-black/60 text-white backdrop-blur-sm border-none">
                      {series._count.chapters} 话
                    </Badge>
                  </div>
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 text-[10px] text-white bg-black/60 px-2 py-0.5 rounded backdrop-blur-sm">
                    <Eye className="w-3 h-3" />
                    {series.views.toLocaleString()}
                  </div>
                </div>
                <div className="space-y-1">
                  <h3 className="font-medium line-clamp-1 group-hover:text-primary transition-colors" title={series.title}>{series.title}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">{series.author || '未知作者'}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 最新更新 (列表布局) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">最新更新</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {feed.map((chapter) => (
              <Link key={chapter.id} href={`/read/${chapter.id}`} className="group">
                <Card className="h-full overflow-hidden border-muted transition-all hover:shadow-md hover:border-primary/50 flex flex-row md:flex-col">
                  {/* 图片部分：移动端左侧小图，桌面端上方大图 */}
                  <div className="relative w-1/3 md:w-full aspect-[3/4] md:aspect-video shrink-0 bg-muted overflow-hidden">
                    {chapter.coverUrl && (
                      <Image
                        src={chapter.coverUrl}
                        alt={chapter.title || ''}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute bottom-2 right-2 hidden md:block space-x-1">
                      {(chapter.isVipOnly || chapter.series.isVipOnly) && (
                        <Badge variant="secondary" className="backdrop-blur-md bg-amber-500/80 text-white border-none text-xs gap-1">
                          <Crown className="w-3 h-3" /> VIP
                        </Badge>
                      )}
                      <Badge variant="secondary" className="backdrop-blur-md bg-black/50 text-white border-none text-xs">
                        第 {chapter.number} 话
                      </Badge>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col p-3 md:p-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold line-clamp-1 group-hover:text-primary transition-colors text-base md:text-lg">
                        {chapter.series.title}
                      </h3>
                      <div className="flex items-center gap-2 md:hidden">
                        {(chapter.isVipOnly || chapter.series.isVipOnly) && (
                          <Badge variant="secondary" className="bg-amber-500/80 text-white border-none text-[10px] px-1 h-5 gap-0.5">
                            <Crown className="w-2.5 h-2.5" /> VIP
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {chapter.number}话
                        </span>
                      </div>
                    </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {chapter.title || `第 ${chapter.number} 话`}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(new Date(chapter.publishedAt), { addSuffix: true, locale: zhCN })}
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {chapter._count.comments}
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>

      </main>
    </div>
  )
}
