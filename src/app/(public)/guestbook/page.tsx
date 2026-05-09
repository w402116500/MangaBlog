import { CommentsSection } from '@/components/comments-section'
import { prisma } from '@/lib/prisma'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: '留言板 - MangaBlog',
  description: '欢迎在这里留下您的建议、反馈或只是随便聊聊。',
}

export const dynamic = 'force-dynamic'

export default async function GuestbookPage() {
  // 获取最新的全站留言 (chapterId 和 seriesId 都为 null)
  const comments = await prisma.comment.findMany({
    where: {
      chapterId: null,
      seriesId: null
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      user: {
        select: {
          nickname: true,
          email: true
        }
      }
    }
  })

  // 序列化日期对象为字符串，以匹配组件接口
  const formattedComments = comments.map(c => ({
    ...c,
    createdAt: c.createdAt.toISOString()
  }))

  return (
    <div className="container py-8 max-w-4xl mx-auto">
      <div className="mb-8 text-center space-y-4">
        <h1 className="text-3xl font-bold">留言板</h1>
        <p className="text-muted-foreground">
          欢迎在这里留下您的建议、反馈，或者只是随便聊聊。
        </p>
      </div>

      <div className="bg-card border rounded-xl p-6 shadow-sm">
        <CommentsSection
          initialComments={formattedComments}
          scope="guestbook"
          allowAnonymous={true} // 留言板允许匿名，降低门槛
        />
      </div>
    </div>
  )
}
