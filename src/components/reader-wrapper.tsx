'use client'

import dynamic from 'next/dynamic'

// 动态导入真正的 Reader 组件，并禁用 SSR
const Reader = dynamic(() => import('@/components/reader').then(mod => mod.Reader), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-black flex items-center justify-center text-white">Loading Reader...</div>
})

export { Reader as ReaderWrapper }
