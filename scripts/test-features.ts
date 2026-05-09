import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🚀 开始功能验证与测试数据注入...')

  // ==========================================
  // 1. 测试公告功能
  // ==========================================
  console.log('\nTesting Announcements...')
  const announcementContent = '🔔 [测试公告] 这是由 Trae AI 自动生成的测试公告，用于验证公告栏功能是否正常工作。'
  
  // 清理旧的测试公告
  await prisma.announcement.deleteMany({
    where: { content: { contains: '[测试公告]' } }
  })

  const announcement = await prisma.announcement.create({
    data: {
      content: announcementContent,
      isActive: true
    }
  })
  console.log(`✅ 已创建测试公告: "${announcement.content}"`)

  // ==========================================
  // 2. 测试分页功能 (确保有足够章节)
  // ==========================================
  console.log('\nTesting Pagination Data...')
  const slug = 'pagination-test-manga'
  
  let series = await prisma.series.findUnique({ where: { slug } })
  if (!series) {
    series = await prisma.series.create({
      data: {
        slug,
        title: '分页测试专用漫画',
        author: 'Trae Test Bot',
        description: '这部漫画用于测试长列表的分页功能。包含超过60个章节。',
        type: 'page'
      }
    })
    console.log(`✅ 创建测试漫画系列: ${series.title}`)
  } else {
    console.log(`ℹ️ 测试漫画系列已存在: ${series.title}`)
  }

  const currentChapters = await prisma.chapter.count({ where: { seriesId: series.id } })
  const targetChapters = 60
  
  if (currentChapters < targetChapters) {
    console.log(`当前章节数 ${currentChapters}, 正在补充至 ${targetChapters}...`)
    const chaptersToCreate = []
    for (let i = currentChapters + 1; i <= targetChapters; i++) {
      chaptersToCreate.push({
        seriesId: series.id,
        number: i,
        title: `第 ${i} 话 - 测试章节`,
        content: `这是第 ${i} 话的测试内容。`,
        publishedAt: new Date(Date.now() - (targetChapters - i) * 86400000) // 每天一更
      })
    }
    
    // SQLite 可能对单次插入有限制，分批处理
    const batchSize = 10
    for (let i = 0; i < chaptersToCreate.length; i += batchSize) {
        const batch = chaptersToCreate.slice(i, i + batchSize);
        await prisma.chapter.createMany({ data: batch })
    }
    console.log(`✅ 已补充 ${chaptersToCreate.length} 个章节`)
  } else {
    console.log(`✅ 章节数量充足 (${currentChapters})，无需补充`)
  }

  // ==========================================
  // 3. 验证评论配置逻辑
  // ==========================================
  console.log('\nTesting Comment Configuration...')
  
  // 模拟：开启匿名评论
  await prisma.siteConfig.upsert({
    where: { key: 'COMMENT_AUTH_REQUIRED' },
    update: { value: 'false' },
    create: { key: 'COMMENT_AUTH_REQUIRED', value: 'false' }
  })
  console.log('✅ 已将评论权限设置为: 允许匿名 (COMMENT_AUTH_REQUIRED = false)')
  
  // 验证读取
  const config = await prisma.siteConfig.findUnique({ where: { key: 'COMMENT_AUTH_REQUIRED' } })
  if (config?.value === 'false') {
      console.log('✅ 数据库配置读取正确')
  } else {
      console.error('❌ 数据库配置读取失败')
  }

  console.log('\n🎉 测试数据准备完成！')
  console.log('1. 首页应显示黄色公告栏')
  console.log('2. 进入 "分页测试专用漫画" 应看到分页器')
  console.log('3. 评论区现在应该允许匿名评论（无需登录）')
  console.log('\n⚠️ 注意：测试完成后，请到后台 /admin/settings 将评论权限改回 "强制登录" 以保证安全。')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
