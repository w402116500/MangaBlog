import fs from 'fs'
import path from 'path'
import archiver from 'archiver'

const OUTPUT_FILE = 'deploy.zip'
const CWD = process.cwd()

async function main() {
  console.log('Starting deployment packaging...')

  // 检查是否已构建 (不需要了，因为我们改为上传源码)
  // if (!fs.existsSync(path.join(CWD, '.next'))) {
  //   console.error('Error: .next folder not found. Please run "npm run build" first.')
  //   process.exit(1)
  // }

  const output = fs.createWriteStream(path.join(CWD, OUTPUT_FILE))
  const archive = archiver('zip', {
    zlib: { level: 9 } // 最高压缩级别
  })

  output.on('close', function () {
    console.log(`\nDeployment package created: ${OUTPUT_FILE}`)
    console.log(`Total size: ${(archive.pointer() / 1024 / 1024).toFixed(2)} MB`)
    console.log('\nUpload this zip file to your server, then unzip and run:')
    console.log('1. npm install')
    console.log('2. npx prisma generate')
    console.log('3. npm run build')
    console.log('4. npx prisma migrate deploy')
    console.log('5. npm start')
  })

  archive.on('error', function (err) {
    throw err
  })

  archive.pipe(output)

  // 1. 添加 src 文件夹 (为了在服务器上重新构建)
  console.log('Adding src folder...')
  archive.directory('src/', 'src')

  // 2. 添加 public 文件夹
  console.log('Adding public folder...')
  archive.directory('public/', 'public')

  // 3. 添加 prisma 文件夹
  console.log('Adding prisma folder...')
  archive.directory('prisma/', 'prisma')

  // 4. 添加配置文件
  console.log('Adding config files...')
  const configFiles = [
    'package.json',
    'package-lock.json',
    'next.config.mjs',
    '.env',
    'postcss.config.mjs',
    'components.json',
    'tsconfig.json',
    'next-env.d.ts'
  ]

  for (const file of configFiles) {
    if (fs.existsSync(path.join(CWD, file))) {
      archive.file(file, { name: file })
    } else {
      console.warn(`Warning: ${file} not found, skipping.`)
    }
  }

  // 5. 不再包含本地 .next 文件夹，因为我们需要在服务器上重新构建
  // 以避免 Windows/Linux 二进制文件不兼容的问题

  await archive.finalize()
}

main().catch(console.error)
