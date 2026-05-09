'use client'

import Image from 'next/image'
import { formatDistanceToNow } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { VisuallyHidden } from '@radix-ui/react-visually-hidden'
import { DialogTitle } from '@radix-ui/react-dialog'

interface Announcement {
  id: string
  content: string
  image: string | null
  createdAt: string
}

interface AnnouncementListProps {
  announcements: Announcement[]
}

export function AnnouncementList({ announcements }: AnnouncementListProps) {
  if (announcements.length === 0) {
    return <div className="text-center text-muted-foreground py-10 text-sm">暂无公告</div>
  }

  return (
    <>
      {announcements.map(a => (
        <div key={a.id} className="bg-background border rounded-lg p-3 shadow-sm space-y-2 hover:border-primary/50 transition-colors">
          <div className="text-sm text-foreground line-clamp-3 leading-relaxed whitespace-pre-wrap">{a.content}</div>
          {a.image && (
            <Dialog>
              <DialogTrigger asChild>
                <div className="relative w-full aspect-video rounded overflow-hidden bg-muted cursor-zoom-in group">
                  <Image
                    src={a.image} 
                    alt="公告图片" 
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 420px"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 text-white bg-black/50 px-2 py-1 rounded text-xs backdrop-blur-sm transition-opacity">
                      点击查看大图
                    </span>
                  </div>
                </div>
              </DialogTrigger>
              <DialogContent className="max-w-4xl w-full p-0 border-none bg-transparent shadow-none overflow-hidden flex items-center justify-center">
                <VisuallyHidden>
                   <DialogTitle>公告图片预览</DialogTitle>
                </VisuallyHidden>
                <div className="relative h-[90vh] w-[90vw]" onClick={(e) => e.stopPropagation()}>
                  <Image
                    src={a.image} 
                    alt="公告图片大图" 
                    fill
                    className="object-contain rounded-lg shadow-2xl"
                    sizes="90vw"
                  />
                </div>
              </DialogContent>
            </Dialog>
          )}
          <p className="text-xs text-muted-foreground pt-1">
            {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true, locale: zhCN })}
          </p>
        </div>
      ))}
    </>
  )
}
