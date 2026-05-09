'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { ChevronLeft, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useReaderStore } from '@/lib/store'
import { cn } from '@/lib/utils'

interface Page {
  id: string
  url: string
  width?: number | null
  height?: number | null
}

interface ReaderProps {
  pages: Page[]
  defaultMode?: 'scroll' | 'page'
  children?: React.ReactNode // 接收底部内容（导航+评论）
  seriesId: string
}

export function Reader({ pages, defaultMode, children, seriesId }: ReaderProps) {
  const { mode, direction, setMode, lastSeriesId, setLastSeriesId } = useReaderStore()
  const [currentPage, setCurrentPage] = useState(0)

  // 初始化：仅当切换到新的漫画系列时，才应用该系列的默认模式
  // 这样可以避免在同一系列切换章节时，重置用户手动修改的阅读模式
  useEffect(() => {
    if (defaultMode && seriesId !== lastSeriesId) {
      setMode(defaultMode)
      setLastSeriesId(seriesId)
    } else if (!lastSeriesId) {
      // 首次访问，初始化
      setLastSeriesId(seriesId)
      if (defaultMode) setMode(defaultMode)
    }
  }, [defaultMode, setMode, seriesId, lastSeriesId, setLastSeriesId])

  // 页漫模式翻页逻辑
  const goToNextPage = useCallback(() => {
    // 允许翻到最后一页之后（显示评论区）
    if (currentPage < pages.length) {
      setCurrentPage(prev => prev + 1)
    }
  }, [currentPage, pages.length])

  const goToPrevPage = useCallback(() => {
    if (currentPage > 0) {
      setCurrentPage(prev => prev - 1)
    }
  }, [currentPage])

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode === 'scroll') return

      if (e.key === 'ArrowRight') {
        if (direction === 'ltr') {
          goToNextPage()
        } else {
          goToPrevPage()
        }
      } else if (e.key === 'ArrowLeft') {
        if (direction === 'ltr') {
          goToPrevPage()
        } else {
          goToNextPage()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mode, direction, goToNextPage, goToPrevPage])

  // --- 渲染逻辑 ---

  // 1. 条漫模式 (Scroll Mode)
  if (mode === 'scroll') {
    return (
      <div className="flex flex-col items-center min-h-screen bg-gray-900 pb-20">
        <ReaderControls />
        <div className="w-full max-w-3xl">
          {pages.map((page, index) => (
            <div key={page.id} className="relative w-full" style={{ aspectRatio: (page.width && page.height) ? `${page.width}/${page.height}` : 'auto' }}>
              {/* 禁用右键 */}
              <Image
                src={page.url}
                alt={`Page ${index + 1}`}
                width={page.width ?? 1200}
                height={page.height ?? 1800}
                className="w-full h-auto block select-none"
                sizes="(max-width: 768px) 100vw, 768px"
                priority={index === 0}
                loading={index === 0 ? 'eager' : 'lazy'}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
          ))}
        </div>

        {/* 底部内容 */}
        <div className="w-full mt-8">
          {children}
        </div>
      </div>
    )
  }

  // 2. 页漫模式 (Page Mode)
  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col items-center justify-center z-50 overflow-y-auto">
      <ReaderControls />

      {/* 最后一页之后：显示评论区 */}
      {currentPage === pages.length ? (
        <div className="w-full min-h-full bg-gray-900 flex flex-col">
          <div className="flex-1 w-full max-w-4xl mx-auto p-4 pt-16">
            <Button
              variant="ghost"
              className="mb-4 text-white hover:bg-white/10"
              onClick={goToPrevPage}
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              回到漫画
            </Button>
            {children}
          </div>
        </div>
      ) : (
        <>
          {/* 点击区域覆盖层 */}
          <div className="absolute inset-0 flex z-10">
            <div
              className="flex-1 cursor-pointer hover:bg-white/5 transition-colors"
              onClick={direction === 'ltr' ? goToPrevPage : goToNextPage}
              title="上一页"
            />
            <div
              className="flex-[2] flex items-center justify-center pointer-events-none"
            >
              {/* 中间区域留空，防止误触 */}
            </div>
            <div
              className="flex-1 cursor-pointer hover:bg-white/5 transition-colors"
              onClick={direction === 'ltr' ? goToNextPage : goToPrevPage}
              title="下一页"
            />
          </div>

          {/* 图片展示区 */}
          <div className="relative h-full w-full flex items-center justify-center p-4">
            <div className="relative h-full w-full max-h-full max-w-full shadow-2xl">
              {/* 禁用右键 */}
              <Image
                src={pages[currentPage].url}
                alt={`Page ${currentPage + 1}`}
                fill
                className="object-contain select-none"
                sizes="100vw"
                priority
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
          </div>

          {/* 页码指示器 */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-4 py-1 rounded-full text-sm z-20">
            {currentPage + 1} / {pages.length}
          </div>
        </>
      )}
    </div>
  )
}

function ReaderControls() {
  const { mode, direction, setMode, setDirection } = useReaderStore()

  return (
    <div className="fixed top-4 right-4 z-50">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="icon" className="rounded-full shadow-lg opacity-50 hover:opacity-100 transition-opacity">
            <Settings className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>阅读模式</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setMode('scroll')} className={cn(mode === 'scroll' && "bg-accent")}>
            条漫模式 (无限滚动)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setMode('page')} className={cn(mode === 'page' && "bg-accent")}>
            页漫模式 (翻页阅读)
          </DropdownMenuItem>

          {mode === 'page' && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>翻页方向</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => setDirection('ltr')} className={cn(direction === 'ltr' && "bg-accent")}>
                从左向右 (←)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDirection('rtl')} className={cn(direction === 'rtl' && "bg-accent")}>
                从右向左 (→ 日漫默认)
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
