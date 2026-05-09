'use client'

import { useState, useEffect } from 'react'
import type { ComponentProps, ComponentType } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { FolderInput, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { WatermarkSettings } from '@/components/watermark-settings'
import { WatermarkConfig } from '@/types/watermark'

interface Series {
  id: string
  title: string
  slug: string
}

interface ChapterGroup {
  number: number
  files: File[]
  status: 'pending' | 'uploading' | 'creating' | 'success' | 'error'
  error?: string
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '处理失败'
}

type DirectoryInputProps = ComponentProps<typeof Input> & {
  webkitdirectory?: string
}

const DirectoryInput = Input as ComponentType<DirectoryInputProps>

export default function ImportPage() {
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('')
  const [groups, setGroups] = useState<ChapterGroup[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [watermarks, setWatermarks] = useState<WatermarkConfig[]>([])
  const [isVipOnly, setIsVipOnly] = useState(false)

  useEffect(() => {
    fetch('/api/series?limit=100')
      .then(res => res.json())
      .then(data => setSeriesList(data))
      .catch(console.error)
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    processFiles(files)
  }

  // 处理拖拽
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const items = e.dataTransfer.items
    const fileList: File[] = []

    // 递归读取文件树
    const traverseFileTree = async (item: FileSystemEntry, path = ''): Promise<void> => {
      if (item.isFile) {
        return new Promise<void>((resolve) => {
          const fileEntry = item as FileSystemFileEntry
          fileEntry.file((file) => {
            // 手动补全 webkitRelativePath，因为拖拽的文件可能没有这个属性
            Object.defineProperty(file, 'webkitRelativePath', {
              value: path + file.name
            })
            fileList.push(file)
            resolve()
          })
        })
      } else if (item.isDirectory) {
        const dirReader = (item as FileSystemDirectoryEntry).createReader()
        return new Promise<void>((resolve) => {
          const readEntries = () => {
            dirReader.readEntries(async (entries) => {
              if (entries.length === 0) {
                resolve()
              } else {
                const promises = entries.map(entry => traverseFileTree(entry, path + item.name + '/'))
                await Promise.all(promises)
                readEntries() // 继续读取（每次最多返回100个）
              }
            })
          }
          readEntries()
        })
      }
    }

    const promises: Promise<void>[] = []
    for (let i = 0; i < items.length; i++) {
      const item = items[i].webkitGetAsEntry()
      if (item) {
        promises.push(traverseFileTree(item))
      }
    }
    await Promise.all(promises)

    // 转换为 FileList 兼容格式进行处理
    if (fileList.length > 0) {
      processFiles(fileList)
    }
  }

  const processFiles = (files: FileList | File[]) => {
    const newGroups: Record<number, File[]> = {}

    // 遍历所有文件并分组
    Array.from(files).forEach(file => {
      // 忽略隐藏文件和非图片文件
      if (file.name.startsWith('.') || !/\.(jpg|jpeg|png|webp)$/i.test(file.name)) return

      // 解析路径: "folder/chapter-31/001.jpg" 或 "chapter-31/001.jpg"
      const pathParts = file.webkitRelativePath.split('/')
      // 查找包含 "chapter-数字" 或纯数字的文件夹名
      // 我们倒序查找，因为最深层的文件夹可能是 chapter-31
      let chapterNum: number | null = null

      for (let i = pathParts.length - 2; i >= 0; i--) {
        const folderName = pathParts[i]
        // 支持小数，例如 chapter-44.1 或 44.1
        const match = folderName.match(/(?:chapter-)?(\d+(?:\.\d+)?)/i)
        if (match) {
          chapterNum = parseFloat(match[1])
          break
        }
      }

      if (chapterNum !== null) {
        if (!newGroups[chapterNum]) newGroups[chapterNum] = []
        newGroups[chapterNum].push(file)
      }
    })

    const groupList = Object.entries(newGroups).map(([num, files]) => ({
      number: parseFloat(num),
      files: files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
      status: 'pending' as const
    })).sort((a, b) => a.number - b.number)

    setGroups(groupList)
  }

  const processQueue = async () => {
    if (!selectedSeriesId || groups.length === 0) return

    setIsProcessing(true)
    const series = seriesList.find(s => s.id === selectedSeriesId)
    if (!series) return

    let successCount = 0

    for (let i = 0; i < groups.length; i++) {
      const group = groups[i]
      if (group.status === 'success') continue // 跳过已成功的

      setProgress({ current: i + 1, total: groups.length })

      // 更新状态为上传中
      setGroups(prev => prev.map((g, idx) => idx === i ? { ...g, status: 'uploading' } : g))

      try {
        // 1. 上传图片 (改为并发上传，每次 3 张，避免 Body 过大)
        const sortedFiles = group.files // 已经排好序了
        const uploadedUrls: string[] = new Array(sortedFiles.length)

        // 分批处理函数
        const uploadFile = async (file: File, index: number) => {
          const formData = new FormData()
          formData.append('folder', `series/${series.slug}/chapter-${group.number}`)
          formData.append('file', file)

          if (watermarks.length > 0) {
            formData.append('watermarks', JSON.stringify(watermarks))
          }

          const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          })

          if (!res.ok) throw new Error(`图片 ${file.name} 上传失败`)
          const { urls } = await res.json()
          uploadedUrls[index] = urls[0]
        }

        // 控制并发数为 3
        const concurrency = 3
        for (let j = 0; j < sortedFiles.length; j += concurrency) {
          const chunk = sortedFiles.slice(j, j + concurrency)
          await Promise.all(chunk.map((file, k) => uploadFile(file, j + k)))
        }

        // 更新状态为创建章节中
        setGroups(prev => prev.map((g, idx) => idx === i ? { ...g, status: 'creating' } : g))

        // 2. 创建章节
        const chapterRes = await fetch('/api/chapters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            seriesSlug: series.slug,
            number: group.number,
            title: `第 ${group.number} 话`,
            pages: uploadedUrls,
            isVipOnly
          })
        })

        if (!chapterRes.ok) {
          const err = await chapterRes.json()
          throw new Error(err.message || '创建章节失败')
        }

        // 成功
        setGroups(prev => prev.map((g, idx) => idx === i ? { ...g, status: 'success' } : g))
        successCount++

      } catch (error) {
        console.error(error)
        setGroups(prev => prev.map((g, idx) => idx === i ? { ...g, status: 'error', error: getErrorMessage(error) } : g))
      }
    }

    setIsProcessing(false)
    if (successCount > 0) {
      alert(`批量导入完成！成功: ${successCount} 章`)
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">批量导入 (Web)</h2>
        <p className="text-muted-foreground">选择包含多个章节文件夹的目录，系统将自动识别并上传。</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>导入配置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>目标作品</Label>
            <Select value={selectedSeriesId} onValueChange={setSelectedSeriesId}>
              <SelectTrigger>
                <SelectValue placeholder="选择目标作品..." />
              </SelectTrigger>
              <SelectContent>
                {seriesList.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>选择文件夹 (支持拖拽)</Label>
            <div
              className="flex items-center justify-center border-2 border-dashed rounded-lg p-10 hover:bg-muted/50 transition-colors cursor-pointer"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <div className="text-center space-y-2">
                <FolderInput className="h-10 w-10 mx-auto text-muted-foreground" />
                <div className="text-sm font-medium">点击选择父文件夹，或直接拖拽多个文件夹到这里</div>
                <div className="text-xs text-muted-foreground">支持同时拖入 chapter-31, chapter-32 等多个文件夹</div>
              </div>
              <DirectoryInput
                id="file-upload"
                type="file"
                webkitdirectory=""
                multiple
                onChange={handleFileSelect}
                disabled={isProcessing}
                className="hidden"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Switch 
                id="isVipOnly" 
                checked={isVipOnly}
                onCheckedChange={setIsVipOnly}
              />
              <Label htmlFor="isVipOnly" className="cursor-pointer">批量设为 VIP 章节</Label>
            </div>
            <p className="text-xs text-muted-foreground">开启后，本次导入的所有章节都将设为 VIP 专属。</p>
          </div>

          <WatermarkSettings
            onChange={setWatermarks}
            previewImage={groups.length > 0 && groups[0].files.length > 0
              ? URL.createObjectURL(groups[0].files[0])
              : null}
          />

          {groups.length > 0 && (
            <div className="border rounded-md p-4 bg-muted/30">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium">待处理列表 ({groups.length} 章)</h3>
                <Button
                  onClick={processQueue}
                  disabled={isProcessing || !selectedSeriesId}
                >
                  {isProcessing ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> 处理中 ({progress.current}/{progress.total})</>
                  ) : (
                    <><FolderInput className="mr-2 h-4 w-4" /> 开始上传</>
                  )}
                </Button>
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                {groups.map((group) => (
                  <div key={group.number} className="flex items-center justify-between p-3 bg-card border rounded text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold w-16">第 {group.number} 话</span>
                      <span className="text-muted-foreground">{group.files.length} 张图片</span>
                    </div>
                    <div>
                      {group.status === 'pending' && <span className="text-muted-foreground">等待中</span>}
                      {group.status === 'uploading' && <span className="text-blue-500 flex items-center"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> 上传图片...</span>}
                      {group.status === 'creating' && <span className="text-orange-500 flex items-center"><Loader2 className="h-3 w-3 mr-1 animate-spin" /> 创建数据...</span>}
                      {group.status === 'success' && <span className="text-green-500 flex items-center"><CheckCircle className="h-4 w-4 mr-1" /> 完成</span>}
                      {group.status === 'error' && <span className="text-red-500 flex items-center" title={group.error}><AlertCircle className="h-4 w-4 mr-1" /> 失败</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
