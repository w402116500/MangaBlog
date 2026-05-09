'use server'

import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { revalidatePath } from 'next/cache'
import { generateRedemptionCode } from '@/lib/code-generator'

// 管理员：生成激活码
export async function generateCodes(count: number, durationDays: number) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    throw new Error('Unauthorized')
  }

  const codes = []
  for (let i = 0; i < count; i++) {
    codes.push({
      code: generateRedemptionCode(),
      durationDays,
      createdBy: session?.user?.email
    })
  }

  // 批量插入
  // 注意：虽然 code 是 unique，但几率极低。如果冲突会报错，这里暂不处理重试逻辑
  await prisma.redemptionCode.createMany({
    data: codes
  })

  revalidatePath('/admin/codes')
  return { success: true, count, codes }
}

// 用户：激活会员
export async function redeemCode(code: string) {
  const session = await auth()
  if (!session?.user?.email) {
    return { success: false, message: '请先登录' }
  }

  const userEmail = session.user.email
  const normalizedCode = code.trim().toUpperCase()

  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. 查找并锁定激活码
      const redemptionCode = await tx.redemptionCode.findUnique({
        where: { code: normalizedCode }
      })

      if (!redemptionCode) {
        throw new Error('无效的激活码')
      }

      if (redemptionCode.isUsed) {
        throw new Error('该激活码已被使用')
      }

      // 2. 获取当前用户信息
      const user = await tx.user.findUniqueOrThrow({
        where: { email: userEmail }
      })

      // 3. 计算新的过期时间
      const now = new Date()
      let newExpiresAt = now

      // 如果当前已经是会员且未过期，则在原基础上叠加
      if (user.vipExpiresAt && user.vipExpiresAt > now) {
        newExpiresAt = new Date(user.vipExpiresAt)
      }

      // 增加天数
      newExpiresAt.setDate(newExpiresAt.getDate() + redemptionCode.durationDays)

      // 4. 更新激活码状态
      await tx.redemptionCode.update({
        where: { id: redemptionCode.id },
        data: {
          isUsed: true,
          usedAt: now,
          usedByUserId: user.id
        }
      })

      // 5. 更新用户 VIP 时间
      await tx.user.update({
        where: { id: user.id },
        data: { vipExpiresAt: newExpiresAt }
      })

      return newExpiresAt
    })

    revalidatePath('/profile')
    return { success: true, expiresAt: result }

  } catch (error) {
    if (error instanceof Error) {
      return { success: false, message: error.message }
    }
    return { success: false, message: '激活失败，请稍后重试' }
  }
}
