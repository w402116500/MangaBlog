'use server'

import { prisma } from '@/lib/prisma'

export async function incrementSeriesView(seriesId: string) {
  try {
    const updated = await prisma.series.update({
      where: { id: seriesId },
      data: {
        views: {
          increment: 1
        }
      },
      select: { views: true }
    })
    return { success: true, views: updated.views }
  } catch (error) {
    console.error('Failed to increment series view:', error)
    return { success: false }
  }
}

export async function incrementChapterView(chapterId: string) {
  try {
    await prisma.chapter.update({
      where: { id: chapterId },
      data: {
        views: {
          increment: 1
        }
      }
    })
  } catch (error) {
    console.error('Failed to increment chapter view:', error)
  }
}

export async function likeSeries(seriesId: string) {
  try {
    // For now, simple increment. In a real app, check user session or IP.
    const updated = await prisma.series.update({
      where: { id: seriesId },
      data: {
        likes: {
          increment: 1
        }
      },
      select: { likes: true }
    })
    return { success: true, likes: updated.likes }
  } catch (error) {
    console.error('Failed to like series:', error)
    return { success: false }
  }
}
