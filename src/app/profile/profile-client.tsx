'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, isAfter } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { redeemCode } from '@/app/actions/vip'
import { changePassword } from '@/app/actions/user-management'
import { Crown, Loader2, Calendar, Lock } from 'lucide-react'
import { Label } from '@/components/ui/label'

interface ProfileProps {
  user: {
    nickname: string | null
    email: string
    role: string
    vipExpiresAt: string | null
  }
}

export function ProfileClient({ user }: ProfileProps) {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const isVip = user.vipExpiresAt && isAfter(new Date(user.vipExpiresAt), new Date())

  const handleRedeem = async () => {
    if (!code) return
    setIsLoading(true)
    try {
      const res = await redeemCode(code)
      if (res.success) {
        toast.success('激活成功！', { description: '会员时长已更新' })
        setCode('')
        router.refresh()
      } else {
        toast.error('激活失败', { description: res.message })
      }
    } catch (error) {
      toast.error('激活失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword || !newPassword || !confirmPassword) return
    
    if (newPassword !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }

    if (newPassword.length < 6) {
      toast.error('新密码至少需要6位')
      return
    }

    setIsChangingPassword(true)
    try {
      const res = await changePassword(currentPassword, newPassword)
      if (res.success) {
        toast.success('密码修改成功')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        toast.error('修改失败', { description: res.message })
      }
    } catch (error) {
      toast.error('修改失败')
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
          {user.nickname?.[0] || user.email[0].toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{user.nickname || '用户'}</h1>
          <p className="text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* VIP Status Card */}
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-900">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-500">
              <Crown className="w-5 h-5 fill-current" />
              会员状态
            </CardTitle>
            <CardDescription className="text-amber-700/80 dark:text-amber-500/80">
              解锁所有 VIP 专属漫画和抢先章节
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold mb-2 text-amber-900 dark:text-amber-400">
              {isVip ? '尊贵会员' : '普通用户'}
            </div>
            {isVip && user.vipExpiresAt && (
              <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-500">
                <Calendar className="w-4 h-4" />
                有效期至：{format(new Date(user.vipExpiresAt), 'yyyy年MM月dd日 HH:mm', { locale: zhCN })}
              </div>
            )}
            {!isVip && (
              <p className="text-sm text-amber-800/80 dark:text-amber-500/80">
                暂未开通会员，输入激活码即可畅享阅读。
              </p>
            )}
          </CardContent>
        </Card>

        {/* Redeem Card */}
        <Card>
          <CardHeader>
            <CardTitle>会员激活 / 续费</CardTitle>
            <CardDescription>请输入您获取的激活码</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Input 
                placeholder="XXXX-XXXX-XXXX" 
                value={code} 
                onChange={e => setCode(e.target.value)}
                className="font-mono uppercase"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleRedeem} disabled={isLoading || !code} className="w-full">
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              立即激活
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5" />
            修改密码
          </CardTitle>
          <CardDescription>
            定期修改密码可以提高账号安全性
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="current">当前密码</Label>
              <Input 
                id="current"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new">新密码</Label>
              <Input 
                id="new"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">确认新密码</Label>
              <Input 
                id="confirm"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <Button type="submit" disabled={isChangingPassword || !currentPassword}>
              {isChangingPassword && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              确认修改
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
