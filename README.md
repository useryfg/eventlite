# EventLite

面向小团队的轻量活动报名系统。创建活动、分享公开报名链接、收集报名、扫码签到、查看统计。

**线上地址：https://eventlite-psi.vercel.app**

> 演示账号：`demo@eventlite.local` / `demo1234`

---

## 能做什么

| 能力 | 说明 |
|---|---|
| **公开报名页** | 一条链接就能收集报名，访客无需注册 |
| **名额硬约束** | 并发抢名额不会超员（行锁 + 唯一约束双保险） |
| **防重复报名** | 同一邮箱同一活动只能报一次，大小写不敏感 |
| **电子票据** | 报名成功即生成唯一票码与签到二维码 |
| **后台管理** | 建活动、看报名者、搜索、分页、导出 CSV |
| **扫码签到** | 输入/粘贴票码即可签到，重复签到幂等 |
| **数据统计** | 报名趋势、访问来源、签到率 |

## 界面

面向 **天津能源集团文娱部门** 的职工活动平台视觉：浅色纸感底 + 墨绿品牌色 + 暖金点缀，衬线大标题。

- 活动广场：品牌 Hero、关键词搜索、全部/可报名/已结束筛选、渐变封面卡片与报名进度
- 活动详情：封面横幅、时间/地点/名额信息块、活动介绍、右侧吸底报名卡（已满 / 已开始 / 报名中三态）+ 分享按钮
- 电子票：票根缺口与虚线分隔、二维码、票码、签到状态
- 后台：侧栏工作台、总览指标卡、报名者表格（搜索 / 分页 / 行内一键签到）、CSV 导出、签到核验页、趋势与来源图表
- 移动端响应式布局，404 / 错误边界 / 骨架屏齐备

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 / 后端 | Next.js 16（App Router）+ React 19 + TypeScript |
| 样式 | Tailwind CSS 4 |
| 数据库 | PostgreSQL 16（Supabase 托管） |
| ORM | Prisma 7 + `@prisma/adapter-pg` |
| 认证 | 自建会话：jose 签发 JWT，存 httpOnly Cookie |
| 图表 | Recharts 3 |
| 部署 | Vercel（CLI 部署）+ Supabase |
| 代码托管 | Gitee |

## 架构

```
浏览器
  │
  ├─ 公开页 /e/[slug]        无需登录，填表报名
  ├─ 票据页 /e/[slug]/ticket/[code]   二维码
  └─ 后台 /dashboard         需登录，JWT 存 httpOnly Cookie
        │
        ▼
   Next.js Route Handlers（Vercel Serverless）
        │
        ▼
   Prisma + PrismaPg 适配器
        │
        ├─ 连接池（6543）→ 应用运行时查询
        └─ 会话连接（5432）→ 迁移与 DDL
        │
        ▼
   Supabase PostgreSQL
```

### 数据模型

```
users ──1:N── events ──1:N── registrations
                  └──1:N── event_views
```

关键约束：

- `events.slug` 全局唯一（公开链接寻址）
- `registrations` 上 `UNIQUE(event_id, email)`（防重复报名）
- `registrations.ticket_code` 全局唯一（签到寻址）

## 并发安全是怎么做的

报名接口在事务内先锁住活动行，再数人数、再插入：

```sql
BEGIN;
  SELECT id, capacity, status, starts_at
  FROM events WHERE slug = $1
  FOR UPDATE;                    -- 后到的事务在这里排队

  -- 计数通过后插入报名记录
COMMIT;
```

第二道防线是数据库唯一约束 `(event_id, email)`。**应用层"先查后写"不可靠**，
并发下两个请求可能同时通过检查，唯一约束负责兜住这种漏网情况。

验收方式：容量 3 的活动打 20 个并发请求，数据库里必须恰好 3 条记录。

## 本地开发

```bash
pnpm install
cp .env.example .env.local     # 填入数据库连接串等
pnpm db:migrate
pnpm db:seed
pnpm dev                       # http://127.0.0.1:3000
```

### 命令

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 开发服务器 |
| `pnpm build` | 生产构建（含 prisma generate） |
| `pnpm typecheck` | 类型检查 |
| `pnpm db:migrate` | 应用数据库迁移 |
| `pnpm db:seed` | 灌演示数据（可重复执行） |
| `pnpm db:inspect` | 只读查看表 / 行数 / 枚举 / 索引 |
| `pnpm verify:all` | 全部 73 项验收（需先启动服务） |

## 验收

四套脚本，共 **73 项**，本地与线上均已全绿：

| 脚本 | 项数 | 覆盖 |
|---|---|---|
| `verify-registration` | 18 | 报名成功、重复报名、**并发抢名额**、活动已开始、参数校验 |
| `verify-auth` | 16 | 未登录跳转、密码校验、Cookie 属性、用户间隔离 |
| `verify-admin` | 19 | 建活动、slug 冲突、搜索、CSV 导出（含 BOM）、归属 403 |
| `verify-checkin` | 20 | 签到幂等、跨活动票据、访问统计、统计页、归属 403 |

```bash
# 本地
pnpm verify:all

# 线上
VERIFY_BASE_URL=https://eventlite-psi.vercel.app pnpm verify:all
```

## 已知限制

- **退出登录不会服务端吊销令牌**。JWT 无状态，删除 Cookie 只是客户端行为，
  已泄露的令牌在 7 天过期前仍有效。要做到立刻失效需要维护会话表，本项目未做。
- **限流是单实例内存计数**。Serverless 下每个实例一份，只能挡住单实例内的粗暴刷接口，
  不是分布式限流。
- **访问统计从功能上线后开始累积**，历史访问无法回溯；且只统计浏览器端上报，
  爬虫与 SSR 不计入。
- **免费层限制**：Supabase 项目长时间无访问会暂停，Vercel Hobby 有带宽与构建时长限制。

## 开发约定

见 [AGENTS.md](AGENTS.md) —— 包含技术栈约束、禁止操作、验收剧本，
以及一份"已知环境坑"清单（Prisma 7 / pnpm / Windows 上踩过的坑及解法）。
