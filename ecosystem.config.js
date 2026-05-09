module.exports = {
  apps: [{
    name: 'my-manga-blog',
    script: 'node_modules/next/dist/bin/next',
    args: 'start -H 0.0.0.0 -p 3002',
    instances: 'max', // 使用所有 CPU 核心 (Cluster Mode)
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G', // 内存占用超过 1G 自动重启，防止内存泄漏
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    },
    // 等待应用发送 'ready' 信号才认为启动成功 (Next.js 默认不支持 process.send('ready')，依靠 listen)
    // 但 PM2 的 reload 机制本身会等待端口监听
    wait_ready: false, 
    listen_timeout: 10000
  }]
}
