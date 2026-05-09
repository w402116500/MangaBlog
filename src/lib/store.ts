import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ReaderState {
  mode: 'scroll' | 'page'
  direction: 'ltr' | 'rtl'
  lastSeriesId?: string
  setMode: (mode: 'scroll' | 'page') => void
  setDirection: (direction: 'ltr' | 'rtl') => void
  setLastSeriesId: (id: string) => void
}

export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      mode: 'scroll', // 默认条漫
      direction: 'rtl', // 默认从右向左（日漫习惯）
      lastSeriesId: undefined,
      setMode: (mode) => set({ mode }),
      setDirection: (direction) => set({ direction }),
      setLastSeriesId: (lastSeriesId) => set({ lastSeriesId }),
    }),
    {
      name: 'reader-storage',
    }
  )
)
