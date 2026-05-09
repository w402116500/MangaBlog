# 赞助会员系统任务列表 (VIP System Tasks)

## 1. 数据库设计与迁移
- [ ] 更新 `prisma/schema.prisma` 添加 `User.vipExpiresAt` 字段
- [ ] 更新 `prisma/schema.prisma` 添加 `User.isBanned` 字段
- [ ] 更新 `prisma/schema.prisma` 添加 `Series.isVipOnly` 和 `Chapter.isVipOnly` 字段
- [ ] 新建 `prisma/schema.prisma` 中的 `RedemptionCode` 模型
- [ ] 运行 `npx prisma migrate dev --name add_vip_system` 生成迁移文件并应用

## 2. 后端逻辑开发 (Server Actions / API)
- [ ] 创建激活码生成工具函数 (`generateCodes`)
- [ ] 创建激活码验证与使用逻辑 (`redeemCode`)
  - [ ] 事务处理：检查码是否存在且未使用 -> 标记已用 -> 更新用户 VIP 时间
- [ ] 创建管理员 API (`/api/admin/codes`, `/api/admin/users`)
  - [ ] 生成激活码接口
  - [ ] 获取激活码列表接口
  - [ ] 手动修改用户 VIP 状态接口
  - [ ] 封禁用户/重置密码接口

## 3. 前端页面开发 - 用户侧
- [ ] 更新用户模型类型定义 (Type Definition)
- [ ] **个人中心** (`/profile` 或侧边栏)：
  - [ ] 显示当前 VIP 状态（剩余天数/过期时间）
  - [ ] 添加激活码输入框和提交按钮
- [ ] **漫画详情页** (`/series/[slug]`)：
  - [ ] 章节列表显示 VIP 锁图标
  - [ ] 点击 VIP 章节时的拦截逻辑（弹窗/跳转）
- [ ] **阅读页** (`/read/[id]`)：
  - [ ] 服务端校验权限（Server Component / Middleware）
  - [ ] 无权限时显示“请先激活会员”提示页

## 4. 前端页面开发 - 管理侧
- [ ] **激活码管理页** (`/admin/codes`)：
  - [ ] 列表展示所有激活码状态
  - [ ] “生成激活码”功能（批量生成、复制）
- [ ] **用户管理页** (`/admin/users`)：
  - [ ] 列表增加“VIP 状态”列、“封禁状态”列
  - [ ] 操作栏增加“设置 VIP”按钮（弹窗设置过期时间）
  - [ ] 操作栏增加“封禁/解封”和“重置密码”按钮
- [ ] **内容编辑页** (`/admin/series/edit`, `/admin/chapters/edit`)：
  - [ ] 添加“是否 VIP 专属”开关

## 5. 测试与验证
- [ ] 测试激活码生成（不重复、格式正确）
- [ ] 测试用户激活（正常累加时间、过期重置时间）
- [ ] 测试 VIP 内容访问权限（未登录/普通用户/过期用户/VIP用户）
- [ ] 测试并发激活同一码的情况
