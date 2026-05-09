'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Switch } from '@/components/ui/switch'
import { Loader2, Trash2, Plus, Megaphone, X } from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { useRouter } from 'next/navigation'

interface Announcement {
  id: string
  content: string
  image: string | null
  isActive: boolean
  createdAt: string
}

interface AnnouncementManagerProps {
  initialAnnouncements: Announcement[]
}

export function AnnouncementManager({ initialAnnouncements }: AnnouncementManagerProps) {
  const router = useRouter()
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements)
  const [newContent, setNewContent] = useState('')
  const [newImage, setNewImage] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        if (e.target?.result) {
          setNewImage(e.target.result as string)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const clearImage = () => {
    setNewImage('')
    // Reset file input if needed, but since we use controlled state for image preview, 
    // just clearing the preview is enough for now. 
    // Ideally we should ref the input to clear it too.
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
    if (fileInput) fileInput.value = ''
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!newContent.trim()) return

    setIsCreating(true)
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: newContent,
          image: newImage || null
        }),
      })

      if (!res.ok) throw new Error('Failed to create')

      const newItem = await res.json()
      setAnnouncements(prev => [newItem, ...prev])
      setNewContent('')
      setNewImage('')
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
      if (fileInput) fileInput.value = ''
      router.refresh()
    } catch {
      alert('发布失败')
    } finally {
      setIsCreating(false)
    }
  }

  async function handleToggleActive(id: string, currentStatus: boolean) {
    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
      })

      if (!res.ok) throw new Error('Failed to update')

      setAnnouncements(prev => prev.map(item => 
        item.id === id ? { ...item, isActive: !currentStatus } : item
      ))
      router.refresh()
    } catch {
      alert('操作失败')
    } finally {
      setLoadingId(null)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定要删除这条公告吗？')) return

    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) throw new Error('Failed to delete')

      setAnnouncements(prev => prev.filter(item => item.id !== id))
      router.refresh()
    } catch {
      alert('删除失败')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-8">
      {/* 发布表单 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plus className="h-5 w-5" /> 发布新公告
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="flex gap-4">
              <Input
                placeholder="请输入公告内容..."
                value={newContent}
                onChange={e => setNewContent(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" disabled={isCreating || !newContent.trim()}>
                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                发布
              </Button>
            </div>
            
            <div className="flex items-center gap-4">
               <div className="flex-1">
                 <Input 
                   type="file" 
                   accept="image/*"
                   onChange={handleImageUpload}
                   className="text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100"
                 />
                 <p className="text-xs text-muted-foreground mt-1">可选：上传图片 (支持 jpg, png, gif)</p>
               </div>
               {newImage && (
                 <div className="relative h-16 w-16 border rounded overflow-hidden">
                   {/* eslint-disable-next-line @next/next/no-img-element */}
                   <img src={newImage} alt="Preview" className="h-full w-full object-cover" />
                   <Button
                     type="button"
                     variant="ghost"
                     size="icon"
                     className="absolute top-0 right-0 h-4 w-4 bg-white/80 hover:bg-white"
                     onClick={clearImage}
                   >
                     <X className="h-3 w-3" />
                   </Button>
                 </div>
               )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 公告列表 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Megaphone className="h-5 w-5" /> 公告列表
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>内容</TableHead>
                <TableHead className="w-[100px]">状态</TableHead>
                <TableHead className="w-[180px]">发布时间</TableHead>
                <TableHead className="w-[120px] text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {announcements.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="font-medium">{item.content}</span>
                      {item.image && (
                        <div className="mt-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img 
                            src={item.image} 
                            alt="公告图片" 
                            className="h-16 w-auto object-contain border rounded bg-white" 
                          />
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={item.isActive}
                        onCheckedChange={() => handleToggleActive(item.id, item.isActive)}
                        disabled={loadingId === item.id}
                      />
                      <span className="text-xs text-muted-foreground">
                        {item.isActive ? '显示' : '隐藏'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(item.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      disabled={loadingId === item.id}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                      {loadingId === item.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {announcements.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    暂无公告
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
