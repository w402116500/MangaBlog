'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Book, FolderInput, LayoutDashboard, Megaphone, MessageSquare, Settings, Ticket, Upload, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AdminSidebar() {
  const pathname = usePathname()

  const navItems = [
    { href: '/admin', label: '仪表盘', icon: LayoutDashboard },
    { href: '/admin/series', label: '作品管理', icon: Book },
    { href: '/admin/upload', label: '发布章节', icon: Upload },
    { href: '/admin/users', label: '用户管理', icon: Users },
    { href: '/admin/codes', label: '激活码管理', icon: Ticket },
    { href: '/admin/import', label: '批量导入', icon: FolderInput },
    { href: '/admin/comments', label: '评论管理', icon: MessageSquare },
    { href: '/admin/announcements', label: '公告管理', icon: Megaphone },
    { href: '/admin/settings', label: '系统设置', icon: Settings },
  ]

  return (
    <aside className="w-64 border-r bg-white dark:bg-card hidden md:flex flex-col">
      <div className="h-16 flex items-center px-6 border-b font-bold text-lg">
        CMS 后台
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t text-xs text-muted-foreground text-center">
        MangaBlog Admin v1.0
      </div>
    </aside>
  )
}

