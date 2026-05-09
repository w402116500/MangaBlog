'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Trash2, Search, X, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import Link from 'next/link'

interface Comment {
  id: string
  content: string
  createdAt: string
  nickname: string // 新增
  user: { nickname: string | null; email: string | null } | null // user 可能是 null
  chapter?: { id: string; number: number; series: { title: string } } | null
  series?: { slug: string; title: string } | null
}

export default function CommentsAdminPage() {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  
  // 筛选状态
  const [seriesTitle, setSeriesTitle] = useState('')
  const [chapterNumber, setChapterNumber] = useState('')
  const [keyword, setKeyword] = useState('')
  const [activeFilters, setActiveFilters] = useState({ seriesTitle: '', chapterNumber: '', keyword: '' })

  const fetchComments = useCallback(async (currentType: string, currentPage: number, filters = activeFilters) => {
    setLoading(true)
    try {
      const url = new URL('/api/comments', window.location.origin)
      url.searchParams.set('limit', '20')
      url.searchParams.set('page', currentPage.toString())
      
      if (currentType !== 'all') {
        url.searchParams.set('type', currentType)
      }

      if (filters.seriesTitle) url.searchParams.set('seriesTitle', filters.seriesTitle)
      if (filters.chapterNumber) url.searchParams.set('chapterNumber', filters.chapterNumber)
      if (filters.keyword) url.searchParams.set('keyword', filters.keyword)

      const res = await fetch(url.toString())
      const data = await res.json()
      setComments(data.comments)
      setTotalPages(data.pages)
    } finally {
      setLoading(false)
    }
  }, [activeFilters])

  useEffect(() => {
    setPage(1)
    fetchComments(type, 1, activeFilters)
  }, [type, activeFilters, fetchComments]) // 当 filters 变化时也会触发

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setActiveFilters({ seriesTitle, chapterNumber, keyword })
  }

  const clearFilters = () => {
    setSeriesTitle('')
    setChapterNumber('')
    setKeyword('')
    setActiveFilters({ seriesTitle: '', chapterNumber: '', keyword: '' })
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    fetchComments(type, newPage, activeFilters)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条评论吗？')) return

    try {
      const res = await fetch(`/api/comments/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setComments(prev => prev.filter(c => c.id !== id))
      } else {
        alert('删除失败')
      }
    } catch {
      alert('删除出错')
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">评论管理</h2>
        <p className="text-muted-foreground">查看和管理所有评论。</p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <Tabs value={type} onValueChange={setType} className="w-[500px]">
            <TabsList>
              <TabsTrigger value="all">全部</TabsTrigger>
              <TabsTrigger value="series">作品留言</TabsTrigger>
              <TabsTrigger value="chapter">章节吐槽</TabsTrigger>
              <TabsTrigger value="guestbook">全站留言</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* 筛选表单 */}
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 p-4 bg-muted/30 rounded-lg border">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">筛选:</span>
          </div>
          
          <Input 
            placeholder="作品标题..." 
            value={seriesTitle}
            onChange={e => setSeriesTitle(e.target.value)}
            className="w-[200px] h-8 text-sm"
          />
          
          <Input 
            placeholder="章节号 (例如 1)" 
            value={chapterNumber}
            onChange={e => setChapterNumber(e.target.value)}
            className="w-[150px] h-8 text-sm"
            type="number"
            step="0.1"
          />

          <Input 
            placeholder="内容 / 用户名..." 
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            className="w-[200px] h-8 text-sm"
          />

          <Button type="submit" size="sm" variant="secondary" className="h-8">
            查询
          </Button>

          {(activeFilters.seriesTitle || activeFilters.chapterNumber || activeFilters.keyword) && (
             <Button type="button" size="sm" variant="ghost" className="h-8 text-muted-foreground" onClick={clearFilters}>
               <X className="h-3 w-3 mr-1" /> 清除
             </Button>
          )}
        </form>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>用户</TableHead>
              <TableHead className="w-[40%]">内容</TableHead>
              <TableHead>来源</TableHead>
              <TableHead>时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">加载中...</TableCell>
              </TableRow>
            ) : comments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">暂无评论</TableCell>
              </TableRow>
            ) : (
              comments.map((comment) => (
                <TableRow key={comment.id}>
                  <TableCell>
                    <div className="font-medium">{comment.user?.nickname || comment.nickname || '匿名'}</div>
                    <div className="text-xs text-muted-foreground">{comment.user?.email || '访客'}</div>
                  </TableCell>
                  <TableCell className="max-w-[300px] truncate" title={comment.content}>
                    {comment.content}
                  </TableCell>
                  <TableCell>
                    {comment.chapter ? (
                      <Link href={`/read/${comment.chapter.id}?admin=true`} className="hover:underline cursor-pointer" target="_blank">
                        <span className="text-xs bg-secondary px-2 py-1 rounded">
                          {comment.chapter.series.title} #{comment.chapter.number}
                        </span>
                      </Link>
                    ) : comment.series ? (
                      <Link href={`/series/${comment.series.slug}`} className="hover:underline cursor-pointer" target="_blank">
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                          {comment.series.title} (作品)
                        </span>
                      </Link>
                    ) : (
                      <Link href="/guestbook" className="hover:underline cursor-pointer" target="_blank">
                        <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 px-2 py-1 rounded">
                          留言板
                        </span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: zhCN })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => handleDelete(comment.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          页码 {page} / {totalPages || 1}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1 || loading}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            上一页
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages || loading}
          >
            下一页
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  )
}
