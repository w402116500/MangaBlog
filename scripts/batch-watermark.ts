
import fs from 'fs';
import path from 'path';
import { processImageWithWatermark } from '@/lib/watermark';
import { WatermarkConfig } from '@/types/watermark';

// === 配置区域 ===

// 输入根目录
const INPUT_BASE_DIR = String.raw`c:\Users\yz\Desktop\个人项目\my-manga-blog\动漫翻译\怪力乱神`;
// 输出根目录 (会自动创建)
const OUTPUT_BASE_DIR = String.raw`c:\Users\yz\Desktop\个人项目\my-manga-blog\动漫翻译\怪力乱神_watermarked`;

// 要处理的章节文件夹名称
const TARGET_FOLDERS = ['104', '105', '106'];

// 水印配置 (可以添加多个图层)
const WATERMARK_CONFIGS: WatermarkConfig[] = [
  {
    type: 'text',
    content: 'MangaBlog 汉化组', // 水印文字
    position: 'tile',            // 全屏平铺
    opacity: 0.15,               // 透明度 (0-1)
    scale: 0.8,                  // 缩放比例
    color: '#000000',            // 颜色
    fontSize: 32,                // 字体大小
    rotation: -30,               // 旋转角度
    gap: 1.5,                    // 水平间距
    gapY: 1.5,                   // 垂直间距
  },
  {
    type: 'text',
    content: '仅供学习交流',      // 第二层水印
    position: 'bottom-right',
    opacity: 0.8,
    scale: 0.5,
    color: '#ffffff',
    fontSize: 24,
  }
];

// === 主逻辑 ===

async function processFolder(folderName: string) {
  const inputDir = path.join(INPUT_BASE_DIR, folderName);
  const outputDir = path.join(OUTPUT_BASE_DIR, folderName);

  if (!fs.existsSync(inputDir)) {
    console.error(`❌ 文件夹不存在: ${inputDir}`);
    return;
  }

  // 创建输出目录
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`📁 创建输出目录: ${outputDir}`);
  }

  // 读取文件
  const files = fs.readdirSync(inputDir);
  const imageFiles = files.filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f));

  console.log(`Found ${imageFiles.length} images in ${folderName}`);

  let successCount = 0;
  let failCount = 0;

  for (const file of imageFiles) {
    const inputPath = path.join(inputDir, file);
    const outputPath = path.join(outputDir, file);

    try {
      // 读取图片
      const inputBuffer = fs.readFileSync(inputPath);

      // 处理图片
      const outputBuffer = await processImageWithWatermark(inputBuffer, WATERMARK_CONFIGS);

      // 写入文件
      fs.writeFileSync(outputPath, outputBuffer);
      
      process.stdout.write('.'); // 进度条效果
      successCount++;
    } catch (error) {
      console.error(`\n❌ 处理失败: ${file}`, error);
      failCount++;
    }
  }

  console.log(`\n✅ ${folderName} 处理完成: 成功 ${successCount}, 失败 ${failCount}`);
}

async function main() {
  console.log('🚀 开始批量添加水印...');
  console.log(`📂 输入目录: ${INPUT_BASE_DIR}`);
  console.log(`📂 输出目录: ${OUTPUT_BASE_DIR}`);
  
  // 确保输出根目录存在
  if (!fs.existsSync(OUTPUT_BASE_DIR)) {
    fs.mkdirSync(OUTPUT_BASE_DIR, { recursive: true });
  }

  for (const folder of TARGET_FOLDERS) {
    await processFolder(folder);
  }

  console.log('\n🎉 所有任务完成!');
}

main().catch(console.error);
