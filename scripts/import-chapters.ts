import fs from 'fs-extra'
import path from 'path'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 配置
const SOURCE_DIR = 'C:\\Users\\yz\\Desktop\\个人项目'
const TARGET_SERIES_SLUG = 'ED' // 你的作品 Slug
const PUBLIC_DIR = path.join(process.cwd(), 'public')

// 文件夹匹配正则：匹配以 "chapter-数字" 结尾的文件夹，支持小数
// 你的文件夹示例：im-the-evil-lord-of-an-intergalactic-empire-chapter-31
const FOLDER_REGEX = /chapter-(\d+(?:\.\d+)?)$/

async function main() {
  console.log('Starting batch import...')

  // 1. 查找系列
  const series = await prisma.series.findUnique({
    where: { slug: TARGET_SERIES_SLUG }
  })

  if (!series) {
    console.error(`Series not found: ${TARGET_SERIES_SLUG}`)
    return
  }
  console.log(`Target Series: ${series.title} (${series.id})`)

  // 2. 扫描源目录
  const items = await fs.readdir(SOURCE_DIR)
  const chapterFolders = []

  for (const item of items) {
    const fullPath = path.join(SOURCE_DIR, item)
    const stat = await fs.stat(fullPath)

    if (stat.isDirectory()) {
      const match = item.match(FOLDER_REGEX)
      if (match) {
        chapterFolders.push({
          path: fullPath,
          number: parseFloat(match[1]), // 章节号
          name: item
        })
      }
    }
  }

  // 按章节号排序
  chapterFolders.sort((a, b) => a.number - b.number)

  console.log(`Found ${chapterFolders.length} chapters to import:`, chapterFolders.map(c => c.number))

  // 3. 处理每个章节
  for (const folder of chapterFolders) {
    await processChapter(folder, series.id)
  }

  console.log('Batch import completed!')
}

async function processChapter(folder: { path: string; number: number; name: string }, seriesId: string) {
  console.log(`Processing Chapter ${folder.number}...`)

  // 检查是否已存在
  const existingChapter = await prisma.chapter.findFirst({
    where: {
      seriesId,
      number: folder.number
    }
  })

  if (existingChapter) {
    console.log(`  Chapter ${folder.number} already exists, skipping...`)
    return
  }

  // 扫描图片
  const files = await fs.readdir(folder.path)
  const images = files.filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f))

  if (images.length === 0) {
    console.warn(`  No images found in ${folder.path}, skipping...`)
    return
  }

  // 图片自然排序 (001.jpg, 002.jpg, 0010.jpg)
  // 提取文件名中的数字进行比较
  images.sort((a, b) => {
    const numA = parseInt(a.match(/\d+/)?.[0] || '0')
    const numB = parseInt(b.match(/\d+/)?.[0] || '0')
    return numA - numB
  })

  // 创建目标目录
  // 路径结构: public/uploads/series/{slug}/chapter-{number}
  const relativePath = `/uploads/series/${TARGET_SERIES_SLUG}/chapter-${folder.number}`
  const targetDir = path.join(PUBLIC_DIR, relativePath)

  await fs.ensureDir(targetDir)

  // 复制图片并生成 Page 数据
  const pagesData = []
  for (let i = 0; i < images.length; i++) {
    const imageName = images[i]
    const sourcePath = path.join(folder.path, imageName)
    const ext = path.extname(imageName)
    const newFileName = `${String(i + 1).padStart(3, '0')}${ext}` // 001.jpg
    const targetPath = path.join(targetDir, newFileName)

    await fs.copy(sourcePath, targetPath)

    pagesData.push({
      url: `${relativePath}/${newFileName}`,
      order: i
    })
  }

  // 写入数据库
  await prisma.chapter.create({
    data: {
      seriesId,
      number: folder.number,
      title: `第 ${folder.number} 话`,
      pages: {
        create: pagesData
      }
    }
  })

  console.log(`  Successfully imported Chapter ${folder.number} with ${pagesData.length} pages.`)
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
