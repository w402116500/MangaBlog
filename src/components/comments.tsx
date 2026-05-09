'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import Link from 'next/link'

interface Comment {
  id: string
  content: string
  createdAt: string
  nickname: string
  user?: {
    nickname: string | null
    avatarUrl: string | null
  }
}

export function Comments({ chapterId }: { chapterId: string }) {
  const { data: session } = useSession()
  const [comments, setComments] = useState<Comment[]>([])
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // 加载评论
  useEffect(() => {
    fetch(`/api/comments?chapterId=${chapterId}`)
      .then(res => res.json())
      .then(data => setComments(data))
  }, [chapterId])

  // 提交评论
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return

    setSubmitting(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapterId, content }),
      })

      if (res.ok) {
        const newComment = await res.json()
        setComments([newComment, ...comments])
        setContent('')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-20">
      <h3 className="text-xl font-bold text-white mb-6">评论 ({comments.length})</h3>

      {/* 发表框 */}
      <Card className="mb-8 bg-gray-900 border-gray-800 text-white">
        <CardContent className="pt-6">
          {session ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex gap-4">
                <Avatar>
                  <AvatarFallback>{session.user?.email?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea
                    placeholder="发表你的看法..."
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    className="bg-gray-800 border-gray-700 min-h-[100px]"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button disabled={submitting || !content.trim()}>
                  {submitting ? '发送中...' : '发表评论'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="text-center py-6 text-gray-400">
              请 <Link href={`/login?callbackUrl=/read/${chapterId}`} className="text-primary hover:underline">登录</Link> 后发表评论
            </div>
          )}
        </CardContent>
      </Card>

      {/* 评论列表 */}
      <div className="space-y-6">
        {comments.map(comment => (
          <div key={comment.id} className="flex gap-4">
            <Avatar className="h-10 w-10">
              <AvatarFallback>{(comment.user?.nickname || comment.nickname)[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gray-200">
                  {comment.user?.nickname || comment.nickname}
                </span>
                <span className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: zhCN })}
                </span>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
                {comment.content}
              </p>
            </div>
          </div>
        ))}
        {comments.length === 0 && (
          <div className="text-center text-gray-600 py-8">
            还没有人评论，来抢沙发吧！
          </div>
        )}
      </div>
    </div>
  )
}
