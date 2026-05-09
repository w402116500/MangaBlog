import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { ChapterList } from './chapter-list' // Client Component for interactive deletes

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function SeriesChaptersPage({ params }: PageProps) {
  const { id } = await params
  
  const series = await prisma.series.findUnique({
    where: { id },
    include: {
      chapters: {
        orderBy: { number: 'desc' },
        include: {
            _count: { select: { pages: true, comments: true } }
        }
      }
    }
  })

  if (!series) notFound()

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/series">
            <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
            </Button>
        </Link>
        <div>
            <h2 className="text-2xl font-bold tracking-tight">{series.title}</h2>
            <p className="text-muted-foreground text-sm">管理该作品下的所有章节</p>
        </div>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>章节列表 ({series.chapters.length})</CardTitle>
        </CardHeader>
        <CardContent>
            <ChapterList chapters={series.chapters} />
        </CardContent>
      </Card>
    </div>
  )
}
