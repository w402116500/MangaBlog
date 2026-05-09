import { prisma } from '@/lib/prisma'
import { UserManager } from './user-manager'

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      nickname: true,
      role: true,
      vipExpiresAt: true,
      isBanned: true,
      createdAt: true
    }
  })

  // 序列化日期对象
  const serializedUsers = users.map(user => ({
    ...user,
    vipExpiresAt: user.vipExpiresAt?.toISOString() || null,
    createdAt: user.createdAt.toISOString()
  }))

  return <UserManager initialUsers={serializedUsers} />
}
