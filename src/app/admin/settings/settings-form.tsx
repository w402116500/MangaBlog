'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { CONFIG_KEYS } from '@/lib/site-config'
import { useRouter } from 'next/navigation'

interface SettingsFormProps {
  initialCommentAuthRequired: boolean
}

export function SettingsForm({ initialCommentAuthRequired }: SettingsFormProps) {
  const router = useRouter()
  const [commentAuthRequired, setCommentAuthRequired] = useState(initialCommentAuthRequired)
  const [loading, setLoading] = useState(false)

  async function handleSave() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: CONFIG_KEYS.COMMENT_AUTH_REQUIRED,
          value: commentAuthRequired.toString()
        })
      })

      if (!res.ok) throw new Error('Failed to update')
      
      router.refresh()
      alert('设置已保存')
    } catch (error) {
      alert('保存失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>评论设置</CardTitle>
          <CardDescription>管理全站的评论权限策略</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between space-x-2">
            <div className="flex flex-col space-y-1">
              <Label htmlFor="comment-auth" className="text-base font-medium">强制登录评论</Label>
              <span className="text-sm text-muted-foreground">
                开启后，只有注册用户才能发表评论；关闭后，允许匿名访客评论。
              </span>
            </div>
            <Switch
              id="comment-auth"
              checked={commentAuthRequired}
              onCheckedChange={setCommentAuthRequired}
            />
          </div>
          
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              保存更改
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
