import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { auth } from '@/auth'
import { z } from 'zod'

const seriesSchema = z.object({
  slug: z.string().min(1, "Slug is required"),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  coverUrl: z.string().optional(),
  author: z.string().optional(),
  status: z.enum(["ongoing", "completed"]).default("ongoing"),
  type: z.enum(["page", "scroll"]).default("page"),
  isVipOnly: z.boolean().default(false),
})

// GET /api/series - 获取所有系列
export async function GET() {
  const series = await prisma.series.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: { select: { chapters: true } }
    }
  })
  return NextResponse.json(series)
}

// POST /api/series - 创建新系列
export async function POST(request: NextRequest) {
  const session = await auth()
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const data = seriesSchema.parse(body)

    const existing = await prisma.series.findUnique({ where: { slug: data.slug } })
    if (existing) {
      return NextResponse.json({ message: 'Slug already exists' }, { status: 400 })
    }

    const series = await prisma.series.create({ data })
    return NextResponse.json(series, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors[0].message }, { status: 400 })
    }
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 })
  }
}
