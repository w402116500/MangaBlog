# MangaBlog 项目开发与维护文档

本文档旨在为后续开发人员提供全面的项目概览，涵盖技术栈、核心逻辑、数据库设计、功能模块详解以及部署流程。

## 1. 项目概览

**MangaBlog** 是一个基于 Next.js 的轻量级漫画阅读博客系统。它支持漫画章节管理、图片上传、用户评论、**VIP 会员系统**以及完善的后台管理功能。

### 技术栈

*   **框架**: Next.js 14+ (App Router)
*   **语言**: TypeScript
*   **数据库**: SQLite (生产环境建议使用 PostgreSQL/MySQL，目前使用 SQLite + Prisma ORM)
*   **认证**: NextAuth.js (v5 beta) - Credentials Provider (邮箱/密码)
*   **UI 组件**: Shadcn UI + Tailwind CSS + Lucide Icons
*   **工具库**: 
    *   `date-fns`: 日期处理
    *   `sonner`: Toast 提示
    *   `bcrypt`: 密码哈希
*   **部署环境**: Linux (宝塔面板) + Nginx + PM2

## 2. 核心业务逻辑

### 2.1 目录结构

*   `src/app`: 页面路由 (App Router)。
    *   `(public)`: 公开访问页面 (首页、漫画详情、阅读页、用户中心)。
    *   `admin`: 后台管理页面 (受 `middleware` 和 `NextAuth` 保护)。
    *   `api`: 后端 API 路由 (文件上传、数据查询、批量操作)。
*   `src/components`: UI 组件。
*   `src/lib`: 工具函数、Prisma 实例 (`prisma.ts`)。
*   `src/app/actions`: Server Actions (处理表单提交、激活码生成、用户管理等)。
*   `prisma`: 数据库模型定义 (`schema.prisma`) 和迁移文件。
*   `public/uploads`: **关键** - 用户上传的漫画图片存储位置。

### 2.2 认证与权限 (Auth & RBAC)

*   **Session**: 基于 JWT 的无状态 Session。
*   **角色**: 
    *   `USER`: 普通用户。
    *   `ADMIN`: 管理员，拥有后台访问权限。
*   **VIP 系统**:
    *   **字段**: `User.vipExpiresAt` (VIP 过期时间)。
    *   **判断逻辑**: 检查当前时间是否在 `vipExpiresAt` 之前。
    *   **权限拦截**: 在阅读页 (`src/app/read/[id]/page.tsx`) 中，如果章节或漫画标记为 `isVipOnly`，则检查用户 VIP 状态。非 VIP 用户会被拦截并引导至激活页面。

### 2.3 激活码系统 (Redemption Code)

*   **生成**: 管理员在后台批量生成激活码，可自定义时长（天数）。
*   **存储**: `RedemptionCode` 表存储激活码、时长、使用状态。
*   **激活**: 用户在个人中心输入激活码，后端验证有效性后，延长用户的 `vipExpiresAt`，并将激活码标记为已使用。
*   **导出**: 支持导出为 CSV 或 TXT 格式，支持按状态（未使用/已使用）和时长筛选。

## 3. 数据库模型设计

主要模型定义在 `prisma/schema.prisma` 中：

### 核心模型

1.  **User (用户)**
    *   `role`: 角色 (`USER` / `ADMIN`)。
    *   `vipExpiresAt`: VIP 到期时间。
    *   `isBanned`: 封禁状态，被封禁用户无法登录。
    *   `redemptionCodes`: 关联使用的激活码。

2.  **Series (漫画系列)**
    *   `slug`: URL 友好的唯一标识符。
    *   `isVipOnly`: **VIP 专属标记**，若为 true，则整部漫画仅限 VIP 观看。
    *   `type`: 阅读模式 (`page` 翻页 / `scroll` 条漫)。

3.  **Chapter (章节)**
    *   `isVipOnly`: **VIP 章节标记**，可单独设置某章节为付费观看（如“抢先看”）。
    *   `pages`: 章节包含的图片列表。

4.  **RedemptionCode (激活码)**
    *   `code`: 唯一的激活码字符串。
    *   `durationDays`: 激活后增加的 VIP 天数。
    *   `isUsed`: 使用状态。
    *   `usedByUserId`: 使用者 ID。

## 4. 功能模块详解

### 4.1 后台管理 (`/admin`)

*   **概览**: 查看系统基础数据。
*   **作品管理**:
    *   创建/编辑漫画，设置 VIP 属性。
    *   章节管理：支持**批量设置 VIP/免费**，批量删除。
*   **上传管理**:
    *   支持批量上传图片并自动创建章节。
    *   支持在导入时直接设置为 VIP 章节。
*   **用户管理**:
    *   用户列表：查看用户 VIP 状态、注册时间。
    *   操作：**修改 VIP 时长**（赠送/扣除）、**封禁/解封**、**重置密码**。
*   **激活码管理**:
    *   批量生成：设置数量和天数。
    *   筛选与导出：按状态/时长筛选，导出 CSV/TXT。
    *   批量删除：清理过期或错误的激活码。

### 4.2 前台用户功能

*   **阅读**: 支持翻页和条漫模式，自动记录阅读历史（本地存储）。
*   **用户中心 (`/profile`)**:
    *   查看 VIP 有效期。
    *   **激活会员**：输入激活码充值。
    *   **修改密码**：用户自助修改登录密码。
*   **评论**: 支持对漫画和章节发表评论（需登录）。

## 5. 部署指南 (宝塔面板 + Nginx)

### 5.1 自动化打包
项目包含 `scripts/package-deploy.js`。
1.  本地运行 `npm run package` 生成 `deploy-package.zip`。
2.  上传至服务器解压。

### 5.2 服务器端构建 (推荐)
由于 Prisma Client 的跨平台兼容性问题，**强烈建议在服务器上进行构建**。

```bash
# 1. 解压代码
unzip -o deploy-package.zip

# 2. 准备环境变量
mv .env.production .env

# 3. 安装依赖 & 生成 Prisma Client
npm install
npx prisma generate

# 4. 构建 & 迁移数据库
npm run build
npx prisma migrate deploy

# 5. 启动服务 (PM2)
pm2 reload ecosystem.config.js
```

### 5.3 Nginx 配置关键点
*   **静态资源**: `/uploads/` 指向 `public/uploads`。
*   **反向代理**: 转发到 `localhost:3000`。
*   **缓存控制**: 动态内容 (`/`) 务必 `proxy_cache off`，否则 Server Actions 会失效（CSRF Token 过期问题）。

## 6. 常见问题 (Troubleshooting)

### 🔴 1. Server Action "Invalid Server Actions request"
*   **原因**: Nginx 反向代理导致 Host 头不一致。
*   **解决**: 在 `next.config.mjs` 中配置 `allowedOrigins`。

### 🔴 2. 登录后 "Unexpected response"
*   **原因**: 服务端报错（如数据库连接失败）。
*   **解决**: 查看 PM2 日志 (`pm2 logs`) 获取详细错误堆栈。

### 🔴 3. 图片上传限制 (413 Error)
*   **解决**: Nginx 配置 `client_max_body_size 100m;`。

### 🔴 4. 激活码导出中文乱码
*   **解决**: 导出 CSV 时已添加 BOM 头 (`\uFEFF`)，Excel 可正常识别。

---
*文档更新日期: 2026-02-21*
