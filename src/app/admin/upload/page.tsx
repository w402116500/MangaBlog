'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Loader2, X } from 'lucide-react'
import Image from 'next/image'
import { WatermarkSettings } from '@/components/watermark-settings'
import { WatermarkConfig } from '@/types/watermark'

interface Series {
  id: string
  slug: string
  title: string
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : '发布失败'
}

export default function UploadPage() {
  const [seriesList, setSeriesList] = useState<Series[]>([])
  const [uploading, setUploading] = useState(false)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [watermarks, setWatermarks] = useState<WatermarkConfig[]>([])
  const [isVipOnly, setIsVipOnly] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/series')
      .then(res => res.json())
      .then(data => setSeriesList(data))
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files)
      setSelectedImages(prev => [...prev, ...files])

      const newPreviews = files.map(file => URL.createObjectURL(file))
      setPreviewUrls(prev => [...prev, ...newPreviews])
    }
  }

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index))
    setPreviewUrls(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (selectedImages.length === 0) {
      alert('请至少上传一张图片')
      return
    }

    setUploading(true)
    const formData = new FormData(e.currentTarget)

    try {
      // 1. 上传图片
      const uploadFormData = new FormData()
      selectedImages.forEach(file => {
        uploadFormData.append('file', file)
      })

      // 添加水印配置
      if (watermarks.length > 0) {
        uploadFormData.append('watermarks', JSON.stringify(watermarks))
      }

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: uploadFormData,
      })

      if (!uploadRes.ok) throw new Error('图片上传失败')
      const { urls } = await uploadRes.json()

      // 2. 创建章节
      const chapterData = {
        seriesSlug: formData.get('seriesSlug'),
        number: parseFloat(formData.get('number') as string),
        title: formData.get('title'),
        content: formData.get('content'),
        pages: urls,
        isVipOnly,
      }

      const createRes = await fetch('/api/chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chapterData),
      })

      if (!createRes.ok) throw new Error('章节创建失败')

      alert('发布成功！')
      router.push('/admin/series') // 跳转回列表
    } catch (error) {
      alert(getErrorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">发布章节</h2>
        <p className="text-muted-foreground">上传图片并发布新的一话。</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>选择作品</Label>
              <Select name="seriesSlug" required>
                <SelectTrigger>
                  <SelectValue placeholder="请选择..." />
                </SelectTrigger>
                <SelectContent>
                  {seriesList.map(series => (
                    <SelectItem key={series.id} value={series.slug}>
                      {series.title} ({series.slug})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>章节号</Label>
                <Input name="number" type="number" step="0.1" placeholder="100" required />
              </div>
              <div className="space-y-2">
                <Label>章节标题 (可选)</Label>
                <Input name="title" placeholder="例如：最终决战" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Switch 
                  id="isVipOnly" 
                  checked={isVipOnly}
                  onCheckedChange={setIsVipOnly}
                />
                <Label htmlFor="isVipOnly" className="cursor-pointer">VIP 专属章节 (付费抢先看)</Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>译者后记 (Markdown)</Label>
              <Textarea name="content" placeholder="写点什么..." />
            </div>

            <div className="space-y-2">
              <Label>上传图片 ({selectedImages.length} 张)</Label>
              <div
                className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer"
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <p className="text-muted-foreground">点击添加图片 (支持多选)</p>
                <Input
                  id="file-upload"
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>

              {/* 图片预览区 */}
              {previewUrls.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 mt-4">
                  {previewUrls.map((url, index) => (
                    <div key={index} className="relative aspect-[2/3] group">
                      <Image
                        src={url}
                        alt={`Page ${index + 1}`}
                        fill
                        className="object-cover rounded border"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] text-center py-0.5">
                        P{index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <WatermarkSettings
              onChange={setWatermarks}
              previewImage={previewUrls.length > 0 ? previewUrls[0] : null}
            />

            <Button type="submit" className="w-full" disabled={uploading}>
              {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {uploading ? '正在上传及发布...' : '确认发布'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
