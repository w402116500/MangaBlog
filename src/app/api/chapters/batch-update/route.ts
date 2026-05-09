import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'

// POST /api/chapters/batch-update
export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { ids, data } = await request.json()

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ message: 'No IDs provided' }, { status: 400 })
    }

    if (!data) {
        return NextResponse.json({ message: 'No data provided' }, { status: 400 })
    }

    // 数据库批量更新
    await prisma.chapter.updateMany({
      where: { id: { in: ids } },
      data: data
    })

    return NextResponse.json({ 
      message: 'Batch update successful', 
      count: ids.length 
    })

  } catch (error) {
    console.error('Batch update error:', error)
    return NextResponse.json({ message: 'Batch update failed' }, { status: 500 })
  }
}
