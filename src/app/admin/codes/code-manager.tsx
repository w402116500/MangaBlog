'use client'

import { useState } from 'react'
import { generateCodes } from '@/app/actions/vip'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { toast } from 'sonner'
import { Loader2, Copy, Download, Trash2, Filter } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'

interface RedemptionCode {
  id: string
  code: string
  durationDays: number
  isUsed: boolean
  usedAt: string | null
  createdAt: string
  createdBy: string | null
  usedByUser?: {
    nickname: string | null
    email: string | null
  } | null
}

export function CodeManager({ initialCodes }: { initialCodes: RedemptionCode[] }) {
  const [codes, setCodes] = useState(initialCodes)
  const [isGenerating, setIsGenerating] = useState(false)
  const [newCodes, setNewCodes] = useState<string[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isBatchDeleting, setIsBatchDeleting] = useState(false)

  // Filters
  const [statusFilter, setStatusFilter] = useState('all') // all, used, unused
  const [durationFilter, setDurationFilter] = useState('all') // all, 30, 90, 365, other, custom
  const [customDuration, setCustomDuration] = useState('')

  // Generation form
  const [count, setCount] = useState(10)
  const [duration, setDuration] = useState(30)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false)
  const [exportType, setExportType] = useState('csv')
  const [exportFilter, setExportFilter] = useState('all') // all, used, unused

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const res = await generateCodes(count, duration)
      if (res.success && res.codes) {
        toast.success('生成成功', { description: `已生成 ${res.count} 个激活码` })
        // 这里只是为了方便复制，实际数据刷新还是依赖页面重新加载或手动刷新
        setNewCodes(res.codes.map(c => c.code))
        setIsDialogOpen(false)
        
        // 简单粗暴刷新页面获取最新数据
        window.location.reload() 
      }
    } catch {
      toast.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('已复制')
  }

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return
    if (!confirm(`确定要删除选中的 ${selectedIds.length} 个激活码吗？`)) return

    setIsBatchDeleting(true)
    try {
      const res = await fetch('/api/codes/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds })
      })

      if (res.ok) {
        toast.success('批量删除成功')
        setCodes(prev => prev.filter(c => !selectedIds.includes(c.id)))
        setSelectedIds([])
      } else {
        toast.error('批量删除失败')
      }
    } catch {
      toast.error('批量删除出错')
    } finally {
      setIsBatchDeleting(false)
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(filteredCodes.map(c => c.id))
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

  // 计算筛选后的列表
  const filteredCodes = codes.filter(code => {
    if (statusFilter === 'used' && !code.isUsed) return false
    if (statusFilter === 'unused' && code.isUsed) return false
    
    if (durationFilter === '30' && code.durationDays !== 30) return false
    if (durationFilter === '90' && code.durationDays !== 90) return false
    if (durationFilter === '365' && code.durationDays !== 365) return false
    if (durationFilter === 'other' && [30, 90, 365].includes(code.durationDays)) return false
    if (durationFilter === 'custom' && customDuration && code.durationDays !== parseInt(customDuration)) return false
    
    return true
  })

  const handleExport = () => {
    // 1. 使用当前的筛选结果
    const codesToExport = filteredCodes

    // 2. 导出 TXT
    if (exportType === 'txt') {
      const content = codesToExport.map(c => c.code).join('\n')
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `codes_${statusFilter}_${format(new Date(), 'yyyyMMddHHmmss')}.txt`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } 
    // 3. 导出 CSV
    else {
      const headers = ['激活码', '时长(天)', '状态', '使用者昵称', '使用者邮箱', '使用时间', '生成时间']
      const rows = codesToExport.map(code => [
        code.code,
        code.durationDays,
        code.isUsed ? '已使用' : '未使用',
        code.usedByUser?.nickname || '',
        code.usedByUser?.email || '',
        code.usedAt ? format(new Date(code.usedAt), 'yyyy-MM-dd HH:mm:ss') : '',
        format(new Date(code.createdAt), 'yyyy-MM-dd HH:mm:ss')
      ])

      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `codes_${statusFilter}_${format(new Date(), 'yyyyMMddHHmmss')}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }

    setIsExportDialogOpen(false)
    toast.success('导出成功')
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">激活码管理</h1>
        <div className="flex gap-2">
          <Dialog open={isExportDialogOpen} onOpenChange={setIsExportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Download className="w-4 h-4 mr-2" />
                导出
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>导出激活码</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>筛选状态</Label>
                  <Select value={exportFilter} onValueChange={setExportFilter}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部</SelectItem>
                      <SelectItem value="unused">未使用</SelectItem>
                      <SelectItem value="used">已使用</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>导出格式</Label>
                  <Select value={exportType} onValueChange={setExportType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="csv">CSV (包含详细信息)</SelectItem>
                      <SelectItem value="txt">TXT (仅激活码，一行一个)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" onClick={handleExport}>
                  确认导出
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>生成激活码</Button>
            </DialogTrigger>
            <DialogContent>
            <DialogHeader>
              <DialogTitle>批量生成激活码</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>数量 (张)</Label>
                <Input 
                  type="number" 
                  min={1} 
                  max={100} 
                  value={count} 
                  onChange={e => setCount(Number(e.target.value))} 
                />
              </div>
              <div className="space-y-2">
                <Label>时长 (天)</Label>
                <Input 
                  type="number" 
                  min={1} 
                  value={duration} 
                  onChange={e => setDuration(Number(e.target.value))} 
                />
              </div>
              <Button className="w-full" onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                确认生成
              </Button>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* 筛选工具栏 */}
      <div className="flex flex-wrap gap-4 items-center bg-muted/30 p-4 rounded-lg border">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">筛选:</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Label className="text-xs">状态</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[120px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="unused">未使用</SelectItem>
              <SelectItem value="used">已使用</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Label className="text-xs">时长</Label>
          <Select value={durationFilter} onValueChange={setDurationFilter}>
            <SelectTrigger className="w-[120px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="30">30 天</SelectItem>
              <SelectItem value="90">90 天</SelectItem>
              <SelectItem value="365">365 天</SelectItem>
              <SelectItem value="other">其他</SelectItem>
              <SelectItem value="custom">自定义</SelectItem>
            </SelectContent>
          </Select>
          
          {durationFilter === 'custom' && (
            <Input 
              type="number" 
              placeholder="天数" 
              className="w-20 h-8" 
              value={customDuration}
              onChange={e => setCustomDuration(e.target.value)}
            />
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={handleBatchDelete}
              disabled={isBatchDeleting}
            >
              {isBatchDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
              删除选中 ({selectedIds.length})
            </Button>
          )}
          <span className="text-xs text-muted-foreground">
            共 {filteredCodes.length} 条数据
          </span>
        </div>
      </div>

      {newCodes.length > 0 && (
        <Card className="bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-900">
          <CardHeader>
            <CardTitle className="text-green-700 dark:text-green-400 text-lg">
              本次生成的激活码 (请及时复制)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-white dark:bg-black p-4 rounded border font-mono text-sm grid grid-cols-2 md:grid-cols-4 gap-2">
              {newCodes.map(code => (
                <div key={code} className="flex items-center justify-between bg-muted p-2 rounded">
                  <span>{code}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(code)}>
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <Button 
                variant="outline" 
                onClick={() => {
                  const text = newCodes.join('\n')
                  copyToClipboard(text)
                }}
              >
                <Copy className="w-4 h-4 mr-2" />
                复制全部
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>所有激活码 ({filteredCodes.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <Checkbox 
                    checked={filteredCodes.length > 0 && selectedIds.length === filteredCodes.length}
                    onCheckedChange={handleSelectAll}
                  />
                </TableHead>
                <TableHead>激活码</TableHead>
                <TableHead>时长</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>使用者</TableHead>
                <TableHead>使用时间</TableHead>
                <TableHead>生成时间</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCodes.map((code) => (
                <TableRow key={code.id}>
                  <TableCell>
                    <Checkbox 
                      checked={selectedIds.includes(code.id)}
                      onCheckedChange={(checked) => handleSelectOne(code.id, checked as boolean)}
                    />
                  </TableCell>
                  <TableCell className="font-mono">{code.code}</TableCell>
                  <TableCell>{code.durationDays} 天</TableCell>
                  <TableCell>
                    <Badge variant={code.isUsed ? 'secondary' : 'outline'} className={code.isUsed ? 'bg-muted text-muted-foreground' : 'text-green-600 border-green-200 bg-green-50'}>
                      {code.isUsed ? '已使用' : '未使用'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {code.usedByUser ? (
                      <div className="flex flex-col text-sm">
                        <span>{code.usedByUser.nickname || '未设置昵称'}</span>
                        <span className="text-xs text-muted-foreground">{code.usedByUser.email}</span>
                      </div>
                    ) : '-'}
                  </TableCell>
                  <TableCell>
                    {code.usedAt ? format(new Date(code.usedAt), 'yyyy-MM-dd HH:mm', { locale: zhCN }) : '-'}
                  </TableCell>
                  <TableCell>
                    {format(new Date(code.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(code.code)}>
                      <Copy className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
