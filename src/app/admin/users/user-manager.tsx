'use client'

import { useState } from 'react'
import { toggleUserBan, updateUserVip, resetUserPassword } from '@/app/actions/user-management'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { format, isAfter } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { toast } from 'sonner'
import { MoreHorizontal, Lock, Unlock, Crown, KeyRound } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface User {
  id: string
  email: string
  nickname: string | null
  role: string
  vipExpiresAt: string | null
  isBanned: boolean
  createdAt: string
}

export function UserManager({ initialUsers }: { initialUsers: User[] }) {
  const [users, setUsers] = useState(initialUsers)
  const [isLoading, setIsLoading] = useState(false)

  // State for dialogs
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [vipDialogOpen, setVipDialogOpen] = useState(false)
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [banAlertOpen, setBanAlertOpen] = useState(false)

  // Form values
  const [vipDays, setVipDays] = useState(30)
  const [newPassword, setNewPassword] = useState('')

  const handleToggleBan = async () => {
    if (!selectedUser) return
    setIsLoading(true)
    try {
      const newBanState = !selectedUser.isBanned
      const res = await toggleUserBan(selectedUser.id, newBanState)
      if (res.success) {
        toast.success(newBanState ? '已封禁用户' : '已解封用户')
        setUsers(users.map(u => u.id === selectedUser.id ? { ...u, isBanned: newBanState } : u))
        setBanAlertOpen(false)
      } else {
        toast.error('操作失败')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateVip = async () => {
    if (!selectedUser) return
    setIsLoading(true)
    try {
      const now = new Date()
      const expiresAt = new Date(now.getTime() + vipDays * 24 * 60 * 60 * 1000)
      const res = await updateUserVip(selectedUser.id, expiresAt)
      if (res.success) {
        toast.success('VIP 时长已更新')
        setUsers(users.map(u => u.id === selectedUser.id ? { ...u, vipExpiresAt: expiresAt.toISOString() } : u))
        setVipDialogOpen(false)
      } else {
        toast.error('操作失败')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetPassword = async () => {
    if (!selectedUser || !newPassword) return
    setIsLoading(true)
    try {
      const res = await resetUserPassword(selectedUser.id, newPassword)
      if (res.success) {
        toast.success('密码重置成功')
        setPasswordDialogOpen(false)
        setNewPassword('')
      } else {
        toast.error('操作失败')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">用户管理</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>所有用户 ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>用户</TableHead>
                <TableHead>角色</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>VIP 到期时间</TableHead>
                <TableHead>注册时间</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const isVip = user.vipExpiresAt && isAfter(new Date(user.vipExpiresAt), new Date())
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{user.nickname || '未设置昵称'}</span>
                        <span className="text-xs text-muted-foreground">{user.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.isBanned ? (
                        <Badge variant="destructive" className="gap-1">
                          <Lock className="w-3 h-3" /> 已封禁
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-green-600 bg-green-50 border-green-200">正常</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {isVip ? (
                        <div className="flex items-center gap-1 text-amber-600 font-medium">
                          <Crown className="w-4 h-4 fill-current" />
                          {format(new Date(user.vipExpiresAt!), 'yyyy-MM-dd', { locale: zhCN })}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(user.createdAt), 'yyyy-MM-dd', { locale: zhCN })}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>操作</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => {
                            setSelectedUser(user)
                            setVipDialogOpen(true)
                          }}>
                            <Crown className="mr-2 h-4 w-4" />
                            赠送/设置 VIP
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            setSelectedUser(user)
                            setPasswordDialogOpen(true)
                          }}>
                            <KeyRound className="mr-2 h-4 w-4" />
                            重置密码
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => {
                              setSelectedUser(user)
                              setBanAlertOpen(true)
                            }}
                            className={user.isBanned ? "text-green-600" : "text-red-600"}
                          >
                            {user.isBanned ? (
                              <>
                                <Unlock className="mr-2 h-4 w-4" /> 解封账号
                              </>
                            ) : (
                              <>
                                <Lock className="mr-2 h-4 w-4" /> 封禁账号
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* VIP Dialog */}
      <Dialog open={vipDialogOpen} onOpenChange={setVipDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>设置 VIP 时长 - {selectedUser?.nickname}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">赠送天数 (从今天开始计算)</label>
              <Input 
                type="number" 
                value={vipDays} 
                onChange={e => setVipDays(Number(e.target.value))} 
                min={1}
              />
              <p className="text-xs text-muted-foreground">
                设置为 0 或负数可取消 VIP 资格
              </p>
            </div>
            <Button onClick={handleUpdateVip} disabled={isLoading} className="w-full">
              确认修改
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Password Reset Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>重置密码 - {selectedUser?.nickname}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">新密码</label>
              <Input 
                type="text" 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)} 
                placeholder="输入新密码"
              />
            </div>
            <Button onClick={handleResetPassword} disabled={isLoading || !newPassword} className="w-full">
              确认重置
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Ban Alert */}
      <AlertDialog open={banAlertOpen} onOpenChange={setBanAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedUser?.isBanned ? '确认解封该账号？' : '确认封禁该账号？'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedUser?.isBanned 
                ? '解封后用户将恢复正常登录权限。' 
                : '封禁后用户将无法登录系统，且会被强制下线。'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleToggleBan}
              className={selectedUser?.isBanned ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {selectedUser?.isBanned ? '确认解封' : '确认封禁'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
