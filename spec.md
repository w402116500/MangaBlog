# 赞助会员系统规划文档 (VIP System Spec)

## 1. 系统概述
本方案旨在为 Manga Blog 添加“赞助会员”功能。通过激活码（Redemption Code）机制，用户可获取会员资格（VIP）。会员资格具有时效性（默认30天），过期需续费。管理员可对内容（作品/章节）设置访问门槛，仅限会员观看。

## 2. 核心功能模块

### 2.1 会员认证与管理
- **激活码机制**：用户通过输入唯一的激活码来激活或延长会员时长。
- **会员状态**：
  - **VIP 有效期**：记录用户的会员过期时间戳。
  - **自动叠加**：若用户已是会员，输入新激活码将在当前过期时间基础上增加时长；若已过期，则从当前时间开始计算。
- **手动管理**：管理员可在后台直接修改用户的会员过期时间（赠送、惩罚、封禁）。
- **通用用户管理**：
  - 管理员可查看用户列表。
  - 支持重置用户密码。
  - 支持封禁用户登录（设置 `isActive` 或 `isBanned` 状态）。

### 2.2 内容访问控制 (Access Control)
- **作品级限制**：整部漫画（Series）可设置为“VIP Only”。
- **章节级限制**：单部漫画中的特定章节（Chapter）可设置为“VIP Only”（常用于付费抢先看）。
- **拦截机制**：
  - 普通用户访问 VIP 内容 -> 跳转/弹窗提示输入激活码。
  - 过期会员访问 VIP 内容 -> 提示续费。
  - 列表页/详情页应有明显的 VIP 标识。

### 2.3 后台管理系统
- **激活码管理**：
  - **批量生成**：支持一次性生成多个激活码（如50个），设置有效天数（默认30天）。
  - **状态查看**：查看激活码列表，包含字段：卡号、生成时间、是否使用、使用者、使用时间。
  - **导出/复制**：方便管理员分发。
- **用户管理**：
  - 查看所有用户列表及 VIP 状态。
  - 手动修改 VIP 过期时间（设为过去时间即为“禁止会员”）。
  - **账号封禁**：禁止用户登录。
  - **重置密码**：管理员可重置用户密码。

---

## 3. 数据库设计 (Schema Changes)

### 3.1 User 表更新
新增字段以支持会员状态管理。

```prisma
model User {
  // ... 现有字段
  vipExpiresAt DateTime? // 会员过期时间。空值或小于当前时间表示非会员。
  isBanned     Boolean   @default(false) // 账号是否被封禁
}
```

### 3.2 Series 表更新
新增内容权限控制字段。

```prisma
model Series {
  // ... 现有字段
  isVipOnly    Boolean   @default(false) // 是否整部作品仅限会员
}
```

### 3.3 Chapter 表更新
新增内容权限控制字段。

```prisma
model Chapter {
  // ... 现有字段
  isVipOnly    Boolean   @default(false) // 是否该章节仅限会员
}
```

### 3.4 新增 RedemptionCode 表
用于存储激活码信息。

```prisma
model RedemptionCode {
  id           String    @id @default(uuid())
  code         String    @unique // 激活码字符 (例如: VIP-8X9A-2B3C)
  durationDays Int       @default(30) // 激活时长（天）
  
  // 使用状态
  isUsed       Boolean   @default(false)
  usedAt       DateTime?
  usedByUserId String?   // 关联使用者
  usedByUser   User?     @relation(fields: [usedByUserId], references: [id])
  
  createdAt    DateTime  @default(now())
  createdBy    String?   // 记录是哪个管理员生成的（可选）
}
```

---

## 4. API 接口设计

### 4.1 用户端 API
| 方法 | 路径 | 描述 |
| :--- | :--- | :--- |
| POST | `/api/user/redeem` | **激活会员**。<br>参数：`{ code: string }`<br>逻辑：校验码有效性 -> 标记码已用 -> 更新 User.vipExpiresAt -> 返回新过期时间。 |
| GET | `/api/user/status` | **获取当前状态**。<br>返回：`{ isVip: boolean, vipExpiresAt: string }` |

### 4.2 管理端 API (需 Admin 权限)
| 方法 | 路径 | 描述 |
| :--- | :--- | :--- |
| GET | `/api/admin/codes` | **获取激活码列表**。<br>参数：`page`, `status` (all/used/unused)。 |
| POST | `/api/admin/codes` | **生成激活码**。<br>参数：`{ count: number, duration: number }`。<br>返回：生成的码列表。 |
| GET | `/api/admin/users` | **获取用户列表**。<br>支持查看 VIP 状态、封禁状态。 |
| PATCH | `/api/admin/users/[id]` | **修改用户信息**。<br>参数：`{ isBanned: boolean, password: string }`（封禁/解封、重置密码）。 |
| PATCH | `/api/admin/users/[id]/vip` | **手动修改会员时长**。<br>参数：`{ expiresAt: string }` 或 `{ action: 'revoke'/'extend', days: number }`。 |

---

## 5. 前端页面规划

### 5.1 个人中心 / 侧边栏
- 显示“我的会员”卡片：
  - 状态：未开通 / 会员中 (显示剩余天数)。
  - 动作：输入框 + “立即激活”按钮。

### 5.2 漫画详情页 / 阅读页
- **标识**：VIP 章节列表右侧显示“VIP”角标或锁头图标。
- **拦截**：
  - 点击 VIP 章节 -> 判断权限。
  - 无权限 -> 弹出 Modal 或跳转至“成为赞助者”页面。
  - 提示文案：“本章节为赞助会员专享，请输入激活码或联系管理员获取。”

### 5.3 后台管理 - 激活码管理
- 表格展示：激活码 | 时长 | 状态 | 使用者 | 生成时间。
- 顶部工具栏：
  - 按钮：“生成激活码” -> 弹窗输入数量（如 10 张）-> 确认后显示生成的码供复制。

### 5.4 后台管理 - 内容编辑
- **发布/编辑漫画**：新增 Switch 开关 `VIP 专属作品`。
- **发布/编辑章节**：新增 Switch 开关 `VIP 专属章节`。

---

## 6. 安全与注意事项
1.  **激活码并发**：使用数据库事务（Transaction）处理激活过程，防止同一激活码被多人瞬间同时使用。
2.  **权限校验**：所有阅读接口（特别是获取图片列表的接口）必须在服务端严格校验 `vipExpiresAt`，不能仅靠前端隐藏。
3.  **防暴破**：激活码接口应限制请求频率（Rate Limit），防止恶意穷举激活码。
4.  **数据格式**：激活码建议使用大写字母+数字组合，剔除易混淆字符（如 O/0, I/1），例如 `ABCD-1234-EFGH`。
