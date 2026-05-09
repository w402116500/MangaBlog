'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Trash2, Pencil, Loader2, Crown } from 'lucide-react'
import { format } from 'date-fns'
import { useRouter } from 'next/navigation'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Chapter {
  id: string
  number: number
  title: string | null
  publishedAt: Date
  isVipOnly: boolean
  _count: {
    pages: number
    comments: number
  }
}

export function ChapterList({ chapters: initialChapters }: { chapters: Chapter[] }) {
  const [chapters, setChapters] = useState(initialChapters)
  const router = useRouter()
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editForm, setEditForm] = useState({ title: '', number: '', isVipOnly: false })
  const [isSaving, setIsSaving] = useState(false)
  
  // 批量删除相关状态
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isBatchDeleting, setIsBatchDeleting] = useState(false)
  const [isBatchUpdating, setIsBatchUpdating] = useState(false)

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(chapters.map(c => c.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id])
    } else {
      setSelectedIds(prev => prev.filter(item => item !== id))
    }
  }

  const handleBatchVipUpdate = async (isVip: boolean) => {
    if (selectedIds.length === 0) return
    if (!confirm(`确定要将选中的 ${selectedIds.length} 个章节设为 ${isVip ? 'VIP' : '免费'} 吗？`)) return

    setIsBatchUpdating(true)
    try {
      const res = await fetch('/api/chapters/batch-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, data: { isVipOnly: isVip } })
      })

      if (res.ok) {
        setChapters(prev => prev.map(c => selectedIds.includes(c.id) ? { ...c, isVipOnly: isVip } : c))
        setSelectedIds([])
        router.refresh()
        alert('批量更新成功')
      } else {
        alert('批量更新失败')
      }
    } catch {
      alert('批量更新出错')
    } finally {
      setIsBatchUpdating(false)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return
    if (!confirm(`确定要删除选中的 ${selectedIds.length} 个章节吗？此操作不可恢复。`)) return

    setIsBatchDeleting(true)
    try {
      const res = await fetch('/api/chapters/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds })
      })

      if (res.ok) {
        setChapters(prev => prev.filter(c => !selectedIds.includes(c.id)))
        setSelectedIds([])
        router.refresh()
        alert('批量删除成功')
      } else {
        alert('批量删除失败')
      }
    } catch {
      alert('批量删除出错')
    } finally {
      setIsBatchDeleting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个章节吗？')) return

    try {
      const res = await fetch(`/api/chapters/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setChapters(prev => prev.filter(c => c.id !== id))
        router.refresh()
      } else {
        alert('删除失败')
      }
    } catch {
      alert('删除出错')
    }
  }

  const handleEditClick = (chapter: Chapter) => {
    setEditingChapter(chapter)
    setEditForm({
      title: chapter.title || '',
      number: chapter.number.toString(),
      isVipOnly: chapter.isVipOnly,
    })
    setIsEditOpen(true)
  }

  const handleSaveEdit = async () => {
    if (!editingChapter) return
    setIsSaving(true)

    try {
      const res = await fetch(`/api/chapters/${editingChapter.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editForm.title,
          number: editForm.number,
          isVipOnly: editForm.isVipOnly,
        }),
      })

      if (res.ok) {
        const updatedChapter = await res.json()
        setChapters(prev =>
          prev.map(c => (c.id === editingChapter.id ? { ...c, ...updatedChapter } : c))
        )
        setIsEditOpen(false)
        router.refresh()
      } else {
        alert('更新失败')
      }
    } catch {
      alert('更新出错')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-4 p-2 bg-muted rounded-md">
          <span className="text-sm">已选择 {selectedIds.length} 项</span>
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={() => handleBatchVipUpdate(true)}
            disabled={isBatchUpdating}
          >
            {isBatchUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Crown className="h-4 w-4 mr-2" />}
            设为 VIP
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => handleBatchVipUpdate(false)}
            disabled={isBatchUpdating}
          >
            {isBatchUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            设为免费
          </Button>
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={handleBatchDelete}
            disabled={isBatchDeleting}
          >
            {isBatchDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
            批量删除
          </Button>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Checkbox 
                checked={chapters.length > 0 && selectedIds.length === chapters.length}
                onCheckedChange={handleSelectAll}
                aria-label="Select all"
              />
            </TableHead>
            <TableHead>章节号</TableHead>
            <TableHead>标题</TableHead>
            <TableHead>类型</TableHead>
            <TableHead>页数</TableHead>
            <TableHead>评论数</TableHead>
            <TableHead>发布时间</TableHead>
            <TableHead className="text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {chapters.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                暂无章节
              </TableCell>
            </TableRow>
          ) : (
            chapters.map((chapter) => (
              <TableRow key={chapter.id}>
                <TableCell>
                  <Checkbox 
                    checked={selectedIds.includes(chapter.id)}
                    onCheckedChange={(checked) => handleSelectOne(chapter.id, checked as boolean)}
                    aria-label={`Select chapter ${chapter.number}`}
                  />
                </TableCell>
                <TableCell className="font-medium">第 {chapter.number} 话</TableCell>
                <TableCell>{chapter.title || '-'}</TableCell>
                <TableCell>
                  {chapter.isVipOnly ? (
                    <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 gap-1">
                      <Crown className="w-3 h-3" /> VIP
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-muted-foreground">免费</Badge>
                  )}
                </TableCell>
                <TableCell>{chapter._count.pages}P</TableCell>
                <TableCell>{chapter._count.comments}</TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {format(new Date(chapter.publishedAt), 'yyyy-MM-dd')}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEditClick(chapter)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600"
                      onClick={() => handleDelete(chapter.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑章节</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="number" className="text-right">
                章节号
              </Label>
              <Input
                id="number"
                type="number"
                step="0.1"
                value={editForm.number}
                onChange={(e) => setEditForm({ ...editForm, number: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="title" className="text-right">
                标题
              </Label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="isVipOnly" className="text-right">
                VIP 章节
              </Label>
              <div className="flex items-center space-x-2 col-span-3">
                <Switch
                  id="isVipOnly"
                  checked={editForm.isVipOnly}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isVipOnly: checked })}
                />
                <span className="text-sm text-muted-foreground">
                  {editForm.isVipOnly ? '付费抢先看' : '免费阅读'}
                </span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSaveEdit} disabled={isSaving}>
              {isSaving ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
