'use client'

import { useEffect } from 'react'
import { incrementChapterView } from '@/app/actions/stats'

export function ChapterTracker({ chapterId }: { chapterId: string }) {
  useEffect(() => {
    incrementChapterView(chapterId)
  }, [chapterId])

  return null
}
