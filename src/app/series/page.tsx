import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function SeriesPage() {
  const seriesList = await prisma.series.findMany({
    orderBy: {
      updatedAt: 'desc'
    },
    include: {
      _count: {
        select: { chapters: true }
      }
    }
  })

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-bold mb-8">我的书架</h1>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {seriesList.map((series) => (
          <Link href={`/series/${series.slug}`} key={series.id} className="group">
            <Card className="h-full overflow-hidden hover:shadow-lg transition-shadow">
              <div className="relative aspect-[2/3] bg-muted">
                {series.coverUrl ? (
                  <Image
                    src={series.coverUrl}
                    alt={series.title}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    暂无封面
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <Badge variant={series.status === 'completed' ? 'secondary' : 'default'}>
                    {series.status === 'completed' ? '已完结' : '连载中'}
                  </Badge>
                </div>
              </div>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-lg line-clamp-1" title={series.title}>
                  {series.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 text-sm text-muted-foreground">
                <p>共 {series._count.chapters} 话</p>
                <p className="mt-1 line-clamp-2 text-xs">{series.author}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
