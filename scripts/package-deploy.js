const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// 确定项目根目录 (假设脚本在 scripts/ 目录下)
const projectRoot = path.join(__dirname, '..');

// 输出文件名
const OUTPUT_FILE = 'deploy-package.zip';
const outputPath = path.join(projectRoot, OUTPUT_FILE);

// 创建输出流
const output = fs.createWriteStream(outputPath);
const archive = archiver('zip', {
    zlib: { level: 9 } // 最高压缩级别
});

// 监听打包完成事件
output.on('close', function () {
    console.log('✅ 部署包打包完成！');
    console.log(`📦 文件位置: ${outputPath}`);
    console.log(`📊 文件大小: ${(archive.pointer() / 1024 / 1024).toFixed(2)} MB`);
    console.log('\n🚀 部署步骤:');
    console.log('1. 将 deploy-package.zip 上传到服务器');
    console.log('2. 解压文件: unzip deploy-package.zip');
    console.log('3. 重命名配置: mv .env.production .env');
    console.log('4. 安装依赖: npm install'); // 去掉 --production，因为需要 build
    console.log('5. 构建项目: npm run build');
    console.log('6. 数据库迁移: npx prisma migrate deploy');
    console.log('7. 启动/重载服务:');
    console.log('   首次启动: pm2 start ecosystem.config.js');
    console.log('   平滑更新: pm2 reload ecosystem.config.js');
    console.log('8. (可选) 清理 Nginx 缓存:');
    console.log('   rm -rf /www/server/nginx/proxy_cache_dir/*');
});

// 监听错误
archive.on('error', function (err) {
    console.error('❌ 打包失败:', err);
    throw err;
});

// 管道流连接
archive.pipe(output);

console.log(`⏳ 开始打包部署文件 (根目录: ${projectRoot})...`);

// 辅助函数：添加目录
function addDirectory(dirName) {
    const fullPath = path.join(projectRoot, dirName);
    if (fs.existsSync(fullPath)) {
        console.log(`  + 添加目录: ${dirName}`);
        archive.directory(fullPath, dirName);
    } else {
        if (dirName === '.next') {
            console.warn('  ⚠️ 警告: .next 目录不存在，请确保先运行 npm run build');
        } else {
            console.log(`  - 跳过目录: ${dirName} (不存在)`);
        }
    }
}

// 辅助函数：添加文件
function addFile(fileName) {
    const fullPath = path.join(projectRoot, fileName);
    if (fs.existsSync(fullPath)) {
        console.log(`  + 添加文件: ${fileName}`);
        archive.file(fullPath, { name: fileName });
    } else {
        console.log(`  - 跳过文件: ${fileName} (不存在)`);
    }
}

// --- 执行添加 ---

// 1. 核心目录
addDirectory('src'); // 添加源码目录，以便在服务器重新构建
addDirectory('scripts'); // 添加脚本目录 (包含导入工具等)

// 特殊处理 public 目录：排除 uploads (避免打包大量测试图片)
const publicPath = path.join(projectRoot, 'public');
if (fs.existsSync(publicPath)) {
    console.log('  + 添加目录: public (自动排除 uploads 目录)');
    archive.glob('**/*', {
        cwd: publicPath,
        ignore: ['uploads/**'], // 排除 uploads 下的所有内容
        dot: true
    }, { prefix: 'public' });
} else {
    console.log('  - 跳过目录: public (不存在)');
}

// 特殊处理 prisma 目录：只打包 schema 和 migrations，排除 .db 文件
// addDirectory('prisma'); 
const prismaPath = path.join(projectRoot, 'prisma');
if (fs.existsSync(prismaPath)) {
    console.log('  + 添加目录: prisma (排除 .db 文件)');
    archive.glob('**/*', {
        cwd: prismaPath,
        ignore: ['*.db', '*.db-journal'], // 排除数据库文件
    }, { prefix: 'prisma' });
}

addDirectory('lib'); // 尝试添加根目录下的 lib (如果有)
addDirectory('components'); // 尝试添加根目录下的 components (如果有)

// 注意：.next 目录不再打包，因为我们决定在服务器上构建
// addDirectory('.next');

// 2. 核心配置文件
const filesToInclude = [
    'package.json',
    'package-lock.json',
    'next.config.mjs',
    'mangablog.conf',
    '.env.production', // 包含环境变量
    'postcss.config.mjs',
    'components.json',
    'tsconfig.json',
    'next-env.d.ts',
    'ecosystem.config.js', // PM2 配置文件
    'install.sh' // 自动安装脚本
];

filesToInclude.forEach(addFile);

// 完成打包
archive.finalize();
