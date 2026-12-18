# AGENTS.md

> 本文件是这个项目的**契约**。任何 AI 助手在改动代码前必须先读它。
> 修改本文件需要项目所有者明确同意。

## 项目是什么

EventLite —— 面向小团队的轻量活动报名系统。
创建活动 → 分享公开报名链接 → 收集报名 → 扫码签到 → 查看统计。

## 技术栈（不要更换）

| 层 | 选型 | 版本 |
|---|---|---|
| 框架 | Next.js App Router | 16.5.1 |
| 语言 | TypeScript | 5.9.3 |
| UI | React + Tailwind CSS | 19.3.1 / 4.3.5 |
| 数据库 | PostgreSQL（Supabase 托管） | 16 |
| ORM | Prisma | 7.10.1 |
| 校验 | Zod | 4.6.7 |
| 认证 | 自建会话（jose JWT + httpOnly Cookie） | — |
| 部署 | Vercel + Supabase | — |

**不要引入**：Express、Nest、Redux、MUI、Ant Design、任何 CSS-in-JS、任何需要另外申请账号的 SaaS 依赖。
新增依赖前必须说明理由，并确认它不需要额外的外部账号或付费。

## 命令

```bash
pnpm install          # 装依赖
pnpm dev              # 本地开发 http://127.0.0.1:3000
pnpm build            # 生产构建
pnpm typecheck        # 类型检查（必须 0 错误）
pnpm db:migrate       # 建表 / 改表
pnpm db:generate      # 生成 Prisma Client
pnpm db:seed          # 灌演示数据（可重复执行）
pnpm db:inspect       # 只读查看表、行数、枚举、索引
pnpm verify           # 报名接口验收（需先启动服务）
pnpm verify:auth      # 登录与权限隔离验收
pnpm verify:admin     # 建活动 / 搜索 / CSV 导出 / 归属 403 验收
pnpm verify:checkin   # 扫码签到 / 重复签到 / 访问统计 / 图表页验收
pnpm verify:all       # 以上四套全跑（共 73 项）
```

> 验收脚本要求服务已在 `http://127.0.0.1:3100` 运行。
> 用 `VERIFY_BASE_URL` 环境变量可指向别的地址。
>
> **命令行约定**：Route Handler 的目录名必须同一层统一。
> `api/events/[slug]/register` 与 `api/events/[slug]/export` 都用 `slug`；
> 一旦混用 `[id]`，Next.js 启动即报
> `You cannot use different slug names for the same dynamic path`。
> 页面路由不受此限，`(dashboard)/dashboard/events/[id]` 可以继续用 `id`。

## 目录约定

```
src/
  app/                 # 路由与页面（App Router）
    (public)/          # 无需登录的页面
    (dashboard)/       # 需要登录的页面
    api/               # 路由处理器
  components/          # 可复用组件
  lib/
    db.ts              # Prisma 单例
    auth.ts            # 会话签发与校验
    validation.ts      # Zod schema 集中处
prisma/
  schema.prisma        # 数据模型（唯一真相来源）
  seed.mjs             # 演示数据
```

## 数据模型约束

- `events.slug` 全局唯一
- `registrations` 上 `UNIQUE(event_id, email)` —— 同一活动同一邮箱只能报名一次
- `registrations.ticket_code` 全局唯一，用于签到页寻址
- 所有时间字段一律用 `TIMESTAMPTZ`，代码里用 UTC，展示时才转本地时区

## 绝对禁止（会破坏项目或泄露数据）

1. ❌ 提交任何 `.env*` 文件（`.env.example` 除外）
2. ❌ 执行 `prisma migrate reset` / `db push --force-reset` / 任何 `DROP`
3. ❌ 对生产库执行迁移或手工 SQL
4. ❌ `git push --force`、`git reset --hard` 已推送的提交
5. ❌ 把数据库连接串、密钥、Token 打印到日志或写进代码
6. ❌ 在项目目录之外创建或修改文件
7. ❌ 删除 `prisma/migrations/` 下已存在的迁移文件

## 验收剧本（每次改动后必须全绿）

```
① pnpm typecheck  → 0 错误
② pnpm build      → 成功
③ 报名成功 → 返回 ticket_code，库中唯一
④ 同邮箱重复报名 → 409，不产生第二条记录
⑤ 容量 3 的活动并发 20 请求 → registrations 恰好 3 条，其余 409
⑥ 未登录访问 /dashboard → 跳转登录
⑦ 用户 A 访问用户 B 的活动 → 403
⑧ 活动已开始 → 报名返回 400
```

第 ⑤ 条是本项目最重要的一条。**任何涉及报名逻辑的改动，都必须重跑并发测试。**
实现方式：数据库事务里 `SELECT ... FOR UPDATE` 锁活动行，或在 insert 时用
`WHERE (SELECT count(*) FROM registrations WHERE event_id = ...) < capacity`
的条件插入，二选一，不要靠应用层先查后写。

## 提交规范

- 一个 commit 只做一件事
- 每个 commit 结束时项目必须能 build 通过
- message 用中文或英文均可，格式：`<范围>: <做了什么>`
  例：`报名: 修复并发超员，改用事务内行锁`

## 前端约定（2026-12 改版后）

- 品牌：**天津能源 · 文娱**（职工文娱活动平台）。主色 `brand-50…950` 在 `src/app/globals.css` 的 `@theme` 里；页面底色 `#f5f6f2`；标题用 `font-serif`，正文 `font-sans`。
- 图标统一用 `src/components/icons.tsx` 的内联 SVG，不引入第三方图标库。
- 活动封面用 `EventCover`（按 slug 哈希取 6 套渐变 + 标题首字），不依赖外链图片。
- 状态都从 `src/lib/presentation.ts` 推导：`getEventPhase` → open / full / ended / draft / cancelled，配 `PHASE_META`；日期统一用 `dateParts / formatDateTime`（Asia/Shanghai）。
- 后台有 `(dashboard)/loading.tsx` 骨架屏（注意：流式响应下 `readyState=complete` 时骨架可能还在，自动化测试要等 `.animate-pulse` 消失再交互）。
- `ShareButton`：桌面端只复制链接，触屏设备才调 `navigator.share`。
- 头像用 `avatarTone(seed)` + `nameInitial(name)` 生成首字色块。

## 已知环境坑（Prisma 7 + pnpm + Windows，都已解决，别改回去）

| 现象 | 原因 | 现在的做法 |
|---|---|---|
| `directUrl` / `url` 报 "no longer supported" | Prisma 7 把连接串移出 schema | 写在 `prisma.config.ts` 的 `datasource.url` |
| `Cannot find module '.prisma/client/default'` | pnpm 隔离布局下默认生成路径与运行时查找路径错位 | generator 显式 `output = "../node_modules/.prisma/client"` |
| `PrismaClient` 运行时缺引擎 | Prisma 7 移除了内置 Rust 引擎 | 必须 `new PrismaPg({ connectionString })` 注入适配器 |
| `.mjs` 里 `import { PrismaClient }` 报 Named export not found | `@prisma/client` 是 CommonJS | 用 `import pkg from "@prisma/client"` 再解构 |
| `prisma migrate dev` 读不到连接串 | Prisma CLI 不自动加载 `.env.local` | `prisma.config.ts` 里 `dotenv` 显式 `path: ".env.local"` |
| Turbopack 报找不到 next 包 | Windows 符号链接解析 | `pnpm-workspace.yaml` 里 `nodeLinker: hoisted`；构建用 `next build --webpack` |
| `.ps1` 中文乱码导致语法错误 | PowerShell 5.1 按 GBK 读无 BOM 的 UTF-8 | 脚本一律存成 **UTF-8 with BOM** |
| `pnpm install` 报 `ERR_PNPM_IGNORED_BUILDS` | pnpm 10+ 默认禁 postinstall | `pnpm-workspace.yaml` 的 `allowBuilds` |

**注意**：每次 `pnpm install` 之后要跑一次 `pnpm db:generate`，
因为 `node_modules/.prisma/client` 会被 install 清掉。
