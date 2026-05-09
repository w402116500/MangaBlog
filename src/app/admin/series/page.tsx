'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Plus, Pencil, Trash2, Loader2, ListOrdered, Crown } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

interface Series {
  id: string
  slug: string
  title: string
  description: string | null
  coverUrl: string | null
  author: string | null
  status: 'ongoing' | 'completed'
  type: 'page' | 'scroll'
  isVipOnly: boolean
  _count: {
    chapters: number
  }
}

export default function SeriesPage() {
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSeries, setEditingSeries] = useState<Series | null>(null)

  // Fetch series
  const fetchSeries = async () => {
    try {
      const res = await fetch('/api/series')
      const data = await res.json()
      setSeriesList(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSeries()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个系列吗？所有章节和评论都会被删除！')) return
    
    try {
      const res = await fetch(`/api/series/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setSeriesList(prev => prev.filter(s => s.id !== id))
      } else {
        alert('删除失败')
      }
    } catch (e) {
      alert('删除出错')
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">作品管理</h2>
          <p className="text-muted-foreground">管理所有漫画系列的信息。</p>
        </div>
        <Button onClick={() => { setEditingSeries(null); setIsDialogOpen(true) }}>
          <Plus className="mr-2 h-4 w-4" />
          新建作品
        </Button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">封面</TableHead>
              <TableHead>标题 / ID</TableHead>
              <TableHead>作者</TableHead>
              <TableHead>类型</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>章节数</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  加载中...
                </TableCell>
              </TableRow>
            ) : seriesList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  暂无作品，点击右上角新建。
                </TableCell>
              </TableRow>
            ) : (
              seriesList.map((series) => (
                <TableRow key={series.id}>
                  <TableCell>
                    {series.coverUrl ? (
                      <div className="relative h-12 w-8 rounded overflow-hidden bg-muted">
                        <Image src={series.coverUrl} alt={series.title} fill className="object-cover" />
                      </div>
                    ) : (
                      <div className="h-12 w-8 bg-muted rounded flex items-center justify-center text-xs">无</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium flex items-center gap-2">
                      {series.title}
                      {series.isVipOnly && (
                        <div className="bg-amber-100 text-amber-700 p-0.5 rounded-full" title="VIP 专属作品">
                          <Crown className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{series.slug}</div>
                  </TableCell>
                  <TableCell>{series.author || '-'}</TableCell>
                  <TableCell>
                    {series.type === 'scroll' ? '条漫' : '页漫'}
                  </TableCell>
                  <TableCell>
                    {series.status === 'completed' ? '已完结' : '连载中'}
                  </TableCell>
                  <TableCell>{series._count.chapters}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Link href={`/admin/series/${series.id}/chapters`}>
                        <Button variant="ghost" size="icon" title="管理章节">
                            <ListOrdered className="h-4 w-4" />
                        </Button>
                    </Link>
                    <Button variant="ghost" size="icon" onClick={() => { setEditingSeries(series); setIsDialogOpen(true) }}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(series.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <SeriesDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen}
        initialData={editingSeries}
        onSuccess={fetchSeries}
      />
    </div>
  )
}

function SeriesDialog({ 
  open, 
  onOpenChange, 
  initialData, 
  onSuccess 
}: { 
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: Series | null
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [slug, setSlug] = useState(initialData?.slug || '')
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState(initialData?.coverUrl || '')
  const [isVipOnly, setIsVipOnly] = useState(initialData?.isVipOnly || false)

  useEffect(() => {
    setSlug(initialData?.slug || '')
    setCoverPreview(initialData?.coverUrl || '')
    setCoverFile(null)
    setIsVipOnly(initialData?.isVipOnly || false)
  }, [initialData])

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!initialData) {
      // 仅在新建时自动生成 Slug
      const title = e.target.value
      // 简单的转换逻辑：英文转小写，空格转横线；中文暂时不管（用户可以手动改）
      const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      setSlug(autoSlug)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0]
      setCoverFile(file)
      setCoverPreview(URL.createObjectURL(file))
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)

    const formData = new FormData(e.currentTarget)
    let data = Object.fromEntries(formData) as any
    data.isVipOnly = isVipOnly
    
    try {
      // 1. 如果有新图片，先上传
      if (coverFile) {
        const uploadFormData = new FormData()
        uploadFormData.append('file', coverFile)
        
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData,
        })
        
        if (!uploadRes.ok) throw new Error('封面上传失败')
        const { urls } = await uploadRes.json()
        data.coverUrl = urls[0] // 覆盖 URL
      }

      const url = initialData ? `/api/series/${initialData.id}` : '/api/series'
      const method = initialData ? 'PUT' : 'POST'
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.message || '操作失败')
      }

      onSuccess()
      onOpenChange(false)
    } catch (error: any) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{initialData ? '编辑作品' : '新建作品'}</DialogTitle>
          <DialogDescription>
            {initialData ? '修改现有的漫画系列信息。' : '创建一个新的漫画系列。'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">标题</Label>
              <Input 
                id="title" 
                name="title" 
                defaultValue={initialData?.title} 
                onChange={handleTitleChange}
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">ID (Slug)</Label>
              <Input 
                id="slug" 
                name="slug" 
                value={slug} 
                onChange={(e) => setSlug(e.target.value)}
                disabled={!!initialData} 
                required 
                placeholder="例如: one-piece" 
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="author">作者</Label>
            <Input id="author" name="author" defaultValue={initialData?.author || ''} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="coverUrl">封面图片</Label>
            <div className="flex gap-4 items-start">
              {coverPreview && (
                <div className="relative w-20 h-28 border rounded overflow-hidden shrink-0">
                  <Image src={coverPreview} alt="Cover Preview" fill className="object-cover" />
                </div>
              )}
              <div className="flex-1 space-y-2">
                <Input 
                  id="file-upload" 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange}
                />
                <Input 
                  id="coverUrl" 
                  name="coverUrl" 
                  defaultValue={initialData?.coverUrl || ''} 
                  placeholder="或者直接输入 URL..." 
                  className="text-xs"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">简介</Label>
            <Textarea id="description" name="description" defaultValue={initialData?.description || ''} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">阅读模式</Label>
              <Select name="type" defaultValue={initialData?.type || 'page'}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="page">页漫 (日漫)</SelectItem>
                  <SelectItem value="scroll">条漫 (韩漫)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">连载状态</Label>
              <Select name="status" defaultValue={initialData?.status || 'ongoing'}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ongoing">连载中</SelectItem>
                  <SelectItem value="completed">已完结</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Switch 
                id="isVipOnly" 
                checked={isVipOnly}
                onCheckedChange={setIsVipOnly}
              />
              <Label htmlFor="isVipOnly" className="cursor-pointer">VIP 专属作品 (全本付费)</Label>
            </div>
            <p className="text-xs text-muted-foreground">开启后，非会员用户无法观看该作品的任何章节。</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
