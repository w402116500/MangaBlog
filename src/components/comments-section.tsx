'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Loader2, Send } from 'lucide-react'
import Link from 'next/link'

interface Comment {
  id: string
  content: string
  createdAt: string
  nickname?: string // 新增
  user: {
    nickname: string | null
    email: string | null
  } | null
}

import { cn } from '@/lib/utils'

interface CommentsSectionProps {
  chapterId?: string
  seriesId?: string
  scope?: 'guestbook' // 新增 scope
  initialComments: Comment[]
  variant?: 'default' | 'dark' // 新增 variant 属性
  allowAnonymous?: boolean
}

export function CommentsSection({ chapterId, seriesId, scope, initialComments, variant = 'default', allowAnonymous = false }: CommentsSectionProps) {
  const { data: session } = useSession()
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const MAX_LENGTH = 500

  // 分页状态
  const [page, setPage] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(initialComments.length >= 20)

  // 根据 variant 决定样式类
  const isDark = variant === 'dark'
  const textColor = isDark ? 'text-gray-100' : 'text-foreground'
  const mutedTextColor = isDark ? 'text-gray-400' : 'text-muted-foreground'
  const inputBg = isDark ? 'bg-gray-800 border-gray-700 text-white placeholder:text-gray-500' : 'bg-background border-input text-foreground'
  const cardBg = isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-muted/50 border-border'
  const avatarFallbackBg = isDark ? 'bg-gray-800 text-gray-400' : 'bg-muted text-muted-foreground'
  const buttonClass = isDark ? 'text-black border-gray-600 hover:bg-gray-700 hover:text-white' : ''

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim() || content.length > MAX_LENGTH) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content, 
          chapterId: scope === 'guestbook' ? undefined : chapterId, 
          seriesId: scope === 'guestbook' ? undefined : seriesId 
        }),
      })

      if (!res.ok) throw new Error('Failed to post comment')

      const newComment = await res.json()
      setComments(prev => [newComment, ...prev])
      setContent('')
    } catch {
      alert('评论失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLoadMore() {
    setLoadingMore(true)
    try {
      const nextPage = page + 1
      const params = new URLSearchParams({
        page: nextPage.toString(),
        limit: '20'
      })
      if (scope === 'guestbook') {
        params.set('scope', 'guestbook')
      } else {
        if (chapterId) params.set('chapterId', chapterId)
        if (seriesId) params.set('seriesId', seriesId)
      }

      const res = await fetch(`/api/comments?${params.toString()}`)
      const data = await res.json()

      if (data.comments.length > 0) {
        setComments(prev => [...prev, ...data.comments])
        setPage(nextPage)
        setHasMore(data.comments.length === 20)
      } else {
        setHasMore(false)
      }
    } catch {
      console.error('Failed to load more comments')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h3 className={cn("text-lg font-bold", textColor)}>评论 ({comments.length})</h3>
      </div>

      {/* 评论输入框 */}
      {session || allowAnonymous ? (
        <form onSubmit={handleSubmit} className="flex gap-4">
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarFallback className="bg-primary text-primary-foreground">
              {session?.user?.email?.[0]?.toUpperCase() || '匿'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="relative">
              <Textarea
                placeholder="写下你的想法..."
                value={content}
                onChange={e => setContent(e.target.value)}
                className={cn("min-h-[100px] focus-visible:ring-primary pb-6", inputBg)}
                maxLength={MAX_LENGTH}
              />
              <div className={cn(
                "absolute bottom-2 right-2 text-xs",
                content.length >= MAX_LENGTH ? "text-red-500 font-bold" : mutedTextColor
              )}>
                {content.length}/{MAX_LENGTH}
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting || !content.trim() || content.length > MAX_LENGTH}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Send className="mr-2 h-4 w-4" />
                发表评论
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <div className={cn("rounded-lg p-6 text-center border", cardBg)}>
          <p className={cn("mb-4", mutedTextColor)}>登录后参与讨论</p>
          <Link href={`/login?callbackUrl=${scope === 'guestbook' ? '/guestbook' : chapterId ? `/read/${chapterId}` : seriesId ? `/series/${seriesId}` : '/'}`}>
            <Button variant="outline" className={buttonClass}>
              去登录
            </Button>
          </Link>
        </div>
      )}

      {/* 评论列表 */}
      <div className="space-y-6">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-4 group">
            <Avatar className={cn("h-10 w-10 border shrink-0", isDark ? "border-gray-700" : "border-border")}>
              <AvatarFallback className={avatarFallbackBg}>
                {comment.user?.email?.[0]?.toUpperCase() || '匿'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className={cn("font-semibold text-sm", textColor)}>
                  {comment.user?.nickname || comment.nickname || '匿名用户'}
                </span>
                <span className={cn("text-xs", mutedTextColor)}>
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: zhCN })}
                </span>
              </div>
              <p className={cn("text-sm leading-relaxed", isDark ? "text-gray-200" : "text-foreground/90")}>{comment.content}</p>
            </div>
          </div>
        ))}

        {comments.length === 0 && (
          <div className={cn("text-center py-10 text-sm", mutedTextColor)}>
            还没有人评论，快来抢沙发！
          </div>
        )}

        {hasMore && (
          <div className="text-center pt-4">
            <Button
              variant="ghost"
              onClick={handleLoadMore}
              disabled={loadingMore}
              className={cn(mutedTextColor, "hover:bg-transparent hover:text-primary")}
            >
              {loadingMore ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> 加载中...</>
              ) : (
                '加载更多评论'
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
