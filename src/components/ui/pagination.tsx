import Link from 'next/link'
import { Button } from './button'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  currentPage: number
  totalPages: number
  baseUrl: string
  searchParams?: Record<string, string>
}

export function Pagination({ currentPage, totalPages, baseUrl, searchParams = {} }: PaginationProps) {
  const getUrl = (page: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', page.toString())
    return `${baseUrl}?${params.toString()}`
  }

  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-2 mt-8">
      <Link 
        href={getUrl(currentPage - 1)} 
        aria-disabled={currentPage <= 1} 
        className={currentPage <= 1 ? "pointer-events-none opacity-50" : ""}
      >
        <Button variant="outline" size="icon" disabled={currentPage <= 1}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </Link>
      
      <span className="text-sm font-medium mx-4 text-muted-foreground">
        {currentPage} / {totalPages}
      </span>

      <Link 
        href={getUrl(currentPage + 1)} 
        aria-disabled={currentPage >= totalPages} 
        className={currentPage >= totalPages ? "pointer-events-none opacity-50" : ""}
      >
        <Button variant="outline" size="icon" disabled={currentPage >= totalPages}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  )
}
