import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

// POST /api/codes/batch-delete
export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { ids } = await request.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: 'No IDs provided' }, { status: 400 })
    }

    // 数据库批量删除
    await prisma.redemptionCode.deleteMany({
      where: { id: { in: ids } }
    })

    return NextResponse.json({ 
      message: 'Batch delete successful', 
      count: ids.length 
    })

  } catch (error) {
    console.error('Batch delete error:', error)
    return NextResponse.json({ message: 'Batch delete failed' }, { status: 500 })
  }
}
