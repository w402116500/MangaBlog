import { prisma } from '@/lib/prisma'
import { CodeManager } from './code-manager'

export const dynamic = 'force-dynamic'

export default async function AdminCodesPage() {
  const codes = await prisma.redemptionCode.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      usedByUser: {
        select: { nickname: true, email: true }
      }
    }
  })

  // 序列化日期对象
  const serializedCodes = codes.map(code => ({
    ...code,
    createdAt: code.createdAt.toISOString(),
    usedAt: code.usedAt?.toISOString() || null
  }))

  return <CodeManager initialCodes={serializedCodes} />
}
