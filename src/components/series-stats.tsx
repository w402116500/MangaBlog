'use client'

import { useEffect, useState } from 'react'
import { incrementSeriesView, likeSeries } from '@/app/actions/stats'
import { Eye, Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SeriesStatsProps {
  seriesId: string
  initialViews: number
  initialLikes: number
}

export function SeriesStats({ seriesId, initialViews, initialLikes }: SeriesStatsProps) {
  const [views, setViews] = useState(initialViews)
  const [likes, setLikes] = useState(initialLikes)
  const [hasLiked, setHasLiked] = useState(false)

  useEffect(() => {
    // Increment view on mount and update with server value
    incrementSeriesView(seriesId).then((res) => {
      if (res && res.success && typeof res.views === 'number') {
        setViews(res.views)
      } else {
        // Fallback: optimistic update if server response fails or format is unexpected
        setViews(v => v + 1)
      }
    })
    
    // Check if user has liked (simple local storage check for now)
    const timer = window.setTimeout(() => {
      setHasLiked(localStorage.getItem(`liked_series_${seriesId}`) === 'true')
    }, 0)

    return () => window.clearTimeout(timer)
  }, [seriesId])

  const handleLike = async () => {
    if (hasLiked) return

    const res = await likeSeries(seriesId)
    if (res && res.success && typeof res.likes === 'number') {
      setLikes(res.likes)
      setHasLiked(true)
      localStorage.setItem(`liked_series_${seriesId}`, 'true')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-6 mt-6 pt-6 border-t">
      <div className="flex items-center gap-2 text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-full text-sm">
        <Eye className="w-4 h-4" />
        <span>{views.toLocaleString()} 次阅读</span>
      </div>
      
      <Button 
        variant={hasLiked ? "secondary" : "outline"}
        size="lg" 
        className={`
          flex items-center gap-2 transition-all duration-300
          ${hasLiked 
            ? 'text-red-500 bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 shadow-sm' 
            : 'hover:text-red-500 hover:border-red-200 hover:bg-red-50/50 dark:hover:bg-red-950/10'
          }
        `}
        onClick={handleLike}
        disabled={hasLiked}
      >
        <Heart 
          className={`w-5 h-5 transition-transform duration-300 ${hasLiked ? 'fill-current scale-110' : 'scale-100'}`} 
        />
        <span className="font-medium">
          {hasLiked ? '已点赞' : '点赞支持'}
        </span>
        <span className="ml-1 px-1.5 py-0.5 rounded text-xs opacity-80">
          ({likes.toLocaleString()})
        </span>
      </Button>
    </div>
  )
}
