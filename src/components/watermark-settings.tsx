'use client'

import { useState, useEffect } from 'react'
import { Trash2, Image as ImageIcon, Shield, Type, Maximize2, X, Loader2, Save, Settings } from 'lucide-react'
import { WatermarkConfig } from '@/types/watermark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

interface WatermarkSettingsProps {
  onChange: (configs: WatermarkConfig[]) => void
  previewImage?: string | null
}

export function WatermarkSettings({ onChange, previewImage: initialPreview }: WatermarkSettingsProps) {
  const [configs, setConfigs] = useState<WatermarkConfig[]>([])
  const [previewImage, setPreviewImage] = useState<string | null>(initialPreview || null)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [serverPreviewImage, setServerPreviewImage] = useState<string | null>(null)

  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Presets state
  const [presets, setPresets] = useState<{ name: string, config: WatermarkConfig[] }[]>([])
  const [presetName, setPresetName] = useState('')
  const [isSaveOpen, setIsSaveOpen] = useState(false)
  const [isManageOpen, setIsManageOpen] = useState(false)

  const [fonts, setFonts] = useState<string[]>([])

  useEffect(() => {
    // Fetch available fonts
    fetch('/api/watermark/fonts')
      .then(res => res.json())
      .then(data => {
        if (data.fonts) setFonts(data.fonts)
      })
      .catch(console.error)
  }, [])

  useEffect(() => {
    if (initialPreview) {
      setPreviewImage(initialPreview)
    }
    // Load presets
    fetch('/api/watermark/presets')
      .then(res => res.json())
      .then(data => {
        if (data.presets) setPresets(data.presets)
      })
      .catch(console.error)
  }, [initialPreview])

  useEffect(() => {
    onChange(configs)
  }, [configs, onChange])

  const savePreset = async () => {
    if (!presetName.trim()) return
    try {
      const res = await fetch('/api/watermark/presets', {
        method: 'POST',
        body: JSON.stringify({ name: presetName, config: configs })
      })
      if (res.ok) {
        const data = await res.json()
        setPresets(data.presets)
        setPresetName('')
        setIsSaveOpen(false)
        alert('预设保存成功')
      }
    } catch {
      alert('保存失败')
    }
  }

  const deletePreset = async (name: string) => {
    if (!confirm(`确定删除预设 "${name}" 吗？`)) return
    try {
      const res = await fetch(`/api/watermark/presets?name=${encodeURIComponent(name)}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        const data = await res.json()
        setPresets(data.presets)
      }
    } catch {
      alert('删除失败')
    }
  }

  const loadPreset = (name: string) => {
    const preset = presets.find(p => p.name === name)
    if (preset) {
      setConfigs(preset.config)
    }
  }

  const addWatermark = (type: 'image' | 'text') => {
    setConfigs(prev => [
      ...prev,
      {
        type,
        content: type === 'text' ? 'MangaBlog' : '',
        position: 'center',
        opacity: 0.5,
        scale: type === 'text' ? 1 : 0.3,
        blend: 'over',
        color: '#ffffff',
        fontSize: 48,
        rotation: 0
      }
    ])
  }

  const removeWatermark = (index: number) => {
    setConfigs(prev => prev.filter((_, i) => i !== index))
  }

  const updateConfig = <K extends keyof WatermarkConfig>(index: number, key: K, value: WatermarkConfig[K]) => {
    setConfigs(prev => prev.map((cfg, i) => i === index ? { ...cfg, [key]: value } : cfg))
  }

  const handleImageUpload = (index: number, file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      if (e.target?.result) {
        updateConfig(index, 'content', e.target.result as string)
      }
    }
    reader.readAsDataURL(file)
  }

  const handlePreviewUpload = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      if (e.target?.result) {
        setPreviewImage(e.target.result as string)
      }
    }
    reader.readAsDataURL(file)
  }

  const applyInvisibleMode = () => {
    // 自动添加一个无感防盗水印层
    const newConfig: WatermarkConfig = {
      type: 'text',
      content: 'MangaBlog', // Default text, user can change
      position: 'tile',
      opacity: 0.05, // 5% 透明度
      scale: 1,
      blend: 'soft-light', // 柔光模式
      color: '#000000',
      fontSize: 24,
      rotation: -45
    }
    setConfigs(prev => [...prev, newConfig])
    alert('已添加“无感防盗”文字水印层。您可以修改文字内容。')
  }

  const generatePreview = async () => {
    if (!previewImage) return

    setIsPreviewLoading(true)
    try {
      const formData = new FormData()

      if (previewImage.startsWith('data:')) {
        const res = await fetch(previewImage)
        const blob = await res.blob()
        formData.append('image', blob, 'preview.jpg')
      } else {
        const res = await fetch(previewImage)
        const blob = await res.blob()
        formData.append('image', blob, 'preview.jpg')
      }

      formData.append('watermarks', JSON.stringify(configs))

      const response = await fetch('/api/watermark/preview', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        const data = await response.json()
        setServerPreviewImage(data.preview)
      } else {
        console.error('Preview failed')
        alert('生成预览失败')
      }
    } catch {
      console.error('Preview error')
      alert('生成预览出错')
    } finally {
      setIsPreviewLoading(false)
    }
  }

  useEffect(() => {
    setServerPreviewImage(null)
  }, [configs])

  const renderPreviewContent = (isFull = false) => {
    const imageToShow = serverPreviewImage || previewImage
    if (!imageToShow) return null

    if (serverPreviewImage) {
      return (
        <div className={`relative w-full ${isFull ? 'min-h-full h-auto py-8' : 'h-full flex items-center justify-center'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={serverPreviewImage}
            alt="Server Preview"
            className={`object-contain ${isFull ? 'mx-auto' : 'max-w-full max-h-full'}`}
            style={isFull ? { width: 'auto', maxWidth: '100%' } : { maxHeight: '500px' }}
          />
        </div>
      )
    }

    return (
      <div className={`relative w-full ${isFull ? 'min-h-full flex items-center justify-center' : 'h-full flex items-center justify-center'}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewImage!}
          alt="Preview Base"
          className={`object-contain opacity-50 ${isFull ? 'max-w-full max-h-[80vh]' : 'max-w-full max-h-full'}`}
          style={isFull ? { maxHeight: '80vh' } : { maxHeight: '500px' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <Button onClick={generatePreview} disabled={isPreviewLoading}>
            {isPreviewLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Maximize2 className="mr-2 h-4 w-4" />}
            生成真实预览
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 预览区域 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">效果预览</CardTitle>
          {previewImage && (
            <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Maximize2 className="mr-2 h-4 w-4" />
                  查看大图
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] w-full h-[95vh] flex flex-col p-0 gap-0">
                <div className="p-4 flex justify-between items-center border-b">
                  <h3 className="font-semibold">水印预览</h3>
                  <Button variant="ghost" size="icon" onClick={() => setIsPreviewOpen(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex-1 overflow-auto p-4 bg-checkerboard flex items-start justify-center">
                  {renderPreviewContent(true)}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Label>上传测试图片</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handlePreviewUpload(e.target.files[0])}
                className="max-w-xs"
              />
            </div>

            <div className="relative border rounded bg-checkerboard min-h-[300px] flex items-center justify-center overflow-hidden">
              {previewImage ? (
                renderPreviewContent(false)
              ) : (
                <div className="text-muted-foreground flex flex-col items-center">
                  <ImageIcon className="h-12 w-12 mb-2 opacity-50" />
                  <p>请上传一张图片来预览水印效果</p>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground text-center">
              * 预览仅供参考，实际合成效果（特别是混合模式）以服务器处理为准
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg font-medium">水印设置</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={applyInvisibleMode} title="全屏平铺 + 极低透明度">
              <Shield className="mr-2 h-4 w-4 text-blue-500" />
              无感防盗
            </Button>
            <Button variant="outline" size="sm" onClick={() => addWatermark('text')}>
              <Type className="mr-2 h-4 w-4" />
              文字水印
            </Button>
            <Button variant="outline" size="sm" onClick={() => addWatermark('image')}>
              <ImageIcon className="mr-2 h-4 w-4" />
              图片水印
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {/* 预设管理区域 */}
          <div className="flex items-center gap-2 mb-4 p-3 border rounded-md bg-muted/40">
            <div className="flex items-center gap-2 flex-1">
              <Label className="whitespace-nowrap text-sm">加载预设:</Label>
              <Select onValueChange={loadPreset}>
                <SelectTrigger className="w-[180px] h-8 text-sm">
                  <SelectValue placeholder="选择预设..." />
                </SelectTrigger>
                <SelectContent>
                  {presets.length === 0 ? (
                    <div className="p-2 text-xs text-muted-foreground text-center">无已存预设</div>
                  ) : (
                    presets.map((p) => (
                      <SelectItem key={p.name} value={p.name}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <Dialog open={isSaveOpen} onOpenChange={setIsSaveOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <Save className="mr-2 h-3 w-3" />
                  保存
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>保存当前配置为预设</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                  <Label>预设名称</Label>
                  <Input
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    placeholder="例如：右上角Logo + 防盗水印"
                    className="mt-2"
                  />
                </div>
                <DialogFooter>
                  <Button onClick={savePreset}>确认保存</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={isManageOpen} onOpenChange={setIsManageOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <Settings className="mr-2 h-3 w-3" />
                  管理
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>管理预设</DialogTitle>
                </DialogHeader>
                <div className="space-y-2 py-4 max-h-[300px] overflow-y-auto">
                  {presets.length === 0 ? (
                    <div className="text-center text-muted-foreground">暂无预设</div>
                  ) : (
                    presets.map(p => (
                      <div key={p.name} className="flex items-center justify-between p-2 border rounded hover:bg-muted/50">
                        <span className="font-medium">{p.name}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => deletePreset(p.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {configs.length === 0 && (
            <div className="text-center text-muted-foreground py-4 text-sm">
              未启用水印。点击右上角添加。
            </div>
          )}

          {configs.map((config, index) => (
            <div key={index} className="border rounded-md p-4 space-y-4 relative bg-muted/20">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 text-destructive hover:bg-destructive/10"
                onClick={() => removeWatermark(index)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 内容设置 */}
                <div className="space-y-2">
                  <Label>{config.type === 'image' ? '图片内容' : '文字内容'}</Label>
                  {config.type === 'image' ? (
                    <div className="flex items-center gap-4">
                      {config.content ? (
                        <div className="relative h-16 w-16 border rounded bg-checkerboard overflow-hidden shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={config.content} alt="Preview" className="h-full w-full object-contain" />
                        </div>
                      ) : (
                        <div className="h-16 w-16 border rounded bg-muted flex items-center justify-center shrink-0">
                          <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => e.target.files?.[0] && handleImageUpload(index, e.target.files[0])}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Input
                        value={config.content}
                        onChange={(e) => updateConfig(index, 'content', e.target.value)}
                        placeholder="输入水印文字..."
                      />
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <Label className="text-xs">颜色</Label>
                          <Input
                            type="color"
                            value={config.color || '#ffffff'}
                            onChange={(e) => updateConfig(index, 'color', e.target.value)}
                            className="h-8"
                          />
                        </div>
                        <div className="flex-1">
                          <Label className="text-xs">字号</Label>
                          <Input
                            type="number"
                            value={config.fontSize || 48}
                            onChange={(e) => updateConfig(index, 'fontSize', parseInt(e.target.value))}
                            className="h-8"
                          />
                        </div>
                      </div>

                      {/* 字体选择 (新增) */}
                      <div className="space-y-1">
                        <Label className="text-xs">字体文件</Label>
                        <Select
                          value={config.fontFamily || ''}
                          onValueChange={(val) => updateConfig(index, 'fontFamily', val === 'default' ? undefined : val)}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="默认字体" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">默认字体</SelectItem>
                            {fonts.map(font => (
                              <SelectItem key={font} value={font}>{font}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>

                {/* 位置 */}
                <div className="space-y-2">
                  <Label>位置</Label>
                  <Select value={config.position} onValueChange={(val) => updateConfig(index, 'position', val as WatermarkConfig['position'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="center">居中</SelectItem>
                      <SelectItem value="tile">全屏平铺 (防盗)</SelectItem>
                      <SelectItem value="top-left">左上角</SelectItem>
                      <SelectItem value="top-right">右上角</SelectItem>
                      <SelectItem value="bottom-left">左下角</SelectItem>
                      <SelectItem value="bottom-right">右下角</SelectItem>
                      <SelectItem value="top">顶部居中</SelectItem>
                      <SelectItem value="bottom">底部居中</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 透明度 */}
                <div className="space-y-2">
                  <Label>透明度 (0-1) {config.opacity}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={config.opacity}
                      onChange={(e) => updateConfig(index, 'opacity', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      value={config.opacity}
                      onChange={(e) => updateConfig(index, 'opacity', parseFloat(e.target.value))}
                      className="w-20"
                      step="0.05"
                      min="0"
                      max="1"
                    />
                  </div>
                </div>

                {/* 缩放 */}
                <div className="space-y-2">
                  <Label>缩放比例 (0-1) {config.scale}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="range"
                      min="0.1"
                      max="2"
                      step="0.1"
                      value={config.scale}
                      onChange={(e) => updateConfig(index, 'scale', parseFloat(e.target.value))}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      value={config.scale}
                      onChange={(e) => updateConfig(index, 'scale', parseFloat(e.target.value))}
                      className="w-20"
                      step="0.1"
                    />
                  </div>
                </div>

                {/* 旋转 (新增) */}
                <div className="space-y-2">
                  <Label>旋转角度 ({config.rotation || 0}°)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="range"
                      min="-180"
                      max="180"
                      step="15"
                      value={config.rotation || 0}
                      onChange={(e) => updateConfig(index, 'rotation', parseInt(e.target.value))}
                      className="flex-1"
                    />
                  </div>
                </div>

                {/* 间距 (仅平铺模式) */}
                {config.position === 'tile' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>水平间距 ({config.gap ?? 0.5})</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="range"
                          min="0"
                          max="5"
                          step="0.1"
                          value={config.gap ?? 0.5}
                          onChange={(e) => updateConfig(index, 'gap', parseFloat(e.target.value))}
                          className="flex-1"
                        />
                        <span className="text-sm w-8">{config.gap ?? 0.5}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>垂直间距 ({config.gapY ?? config.gap ?? 0.5})</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="range"
                          min="0"
                          max="10"
                          step="0.5"
                          value={config.gapY ?? config.gap ?? 0.5}
                          onChange={(e) => updateConfig(index, 'gapY', parseFloat(e.target.value))}
                          className="flex-1"
                        />
                        <span className="text-sm w-8">{config.gapY ?? config.gap ?? 0.5}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 混合模式 */}
                <div className="space-y-2">
                  <Label>混合模式</Label>
                  <Select value={config.blend || 'over'} onValueChange={(val) => updateConfig(index, 'blend', val as WatermarkConfig['blend'])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="over">正常 (Over)</SelectItem>
                      <SelectItem value="multiply">正片叠底 (Multiply)</SelectItem>
                      <SelectItem value="screen">滤色 (Screen)</SelectItem>
                      <SelectItem value="overlay">叠加 (Overlay)</SelectItem>
                      <SelectItem value="soft-light">柔光 (Soft Light)</SelectItem>
                      <SelectItem value="hard-light">强光 (Hard Light)</SelectItem>
                      <SelectItem value="difference">差值 (Difference)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
