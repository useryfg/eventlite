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
```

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
