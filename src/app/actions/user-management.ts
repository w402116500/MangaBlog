'use server'

import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import bcrypt from 'bcryptjs'

// 检查是否为管理员
async function checkAdmin() {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }
  return session
}

// 封禁/解封用户
export async function toggleUserBan(userId: string, isBanned: boolean) {
  try {
    await checkAdmin()
    
    await prisma.user.update({
      where: { id: userId },
      data: { isBanned }
    })
    
    revalidatePath('/admin/users')
    return { success: true }
  } catch {
    return { success: false, message: '操作失败' }
  }
}

// 修改用户 VIP 时间
export async function updateUserVip(userId: string, expiresAt: Date | null) {
  try {
    await checkAdmin()
    
    await prisma.user.update({
      where: { id: userId },
      data: { vipExpiresAt: expiresAt }
    })
    
    revalidatePath('/admin/users')
    return { success: true }
  } catch {
    return { success: false, message: '操作失败' }
  }
}

// 管理员重置用户密码
export async function resetUserPassword(userId: string, newPassword: string) {
  try {
    await checkAdmin()
    
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    })
    
    return { success: true }
  } catch {
    return { success: false, message: '操作失败' }
  }
}

// 用户修改自己的密码
export async function changePassword(currentPassword: string, newPassword: string) {
  const session = await auth()
  if (!session?.user?.email) {
    return { success: false, message: '请先登录' }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user || !user.password) {
      return { success: false, message: '用户不存在或设置错误' }
    }

    // 验证当前密码
    const isValid = await bcrypt.compare(currentPassword, user.password)
    if (!isValid) {
      return { success: false, message: '当前密码错误' }
    }

    // 更新新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword }
    })

    return { success: true }
  } catch (error) {
    console.error('Change password error:', error)
    return { success: false, message: '修改密码失败，请稍后重试' }
  }
}
