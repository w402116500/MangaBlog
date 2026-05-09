import { prisma } from '@/lib/prisma'
import { AnnouncementManager } from './announcement-manager'

export const dynamic = 'force-dynamic'

export default async function AnnouncementsPage() {
  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: 'desc' }
  })

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">公告管理</h1>
        <p className="text-muted-foreground">发布和管理网站公告消息。</p>
      </div>
      <AnnouncementManager 
        initialAnnouncements={announcements.map(a => ({
          ...a,
          image: a.image || null,
          createdAt: a.createdAt.toISOString()
        }))} 
      />
    </div>
  )
}
