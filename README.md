# EventLite

面向小团队的轻量活动报名系统。创建活动、分享公开报名链接、收集报名、扫码签到、查看统计。

## 状态

🚧 开发中 —— 目前完成「项目骨架」阶段。

## 技术栈

- **前端 / 后端**：Next.js 16（App Router）+ TypeScript
- **数据库**：PostgreSQL（Supabase）+ Prisma
- **样式**：Tailwind CSS 4
- **部署**：Vercel + Supabase

## 本地开发

```bash
pnpm install
cp .env.example .env.local   # 然后填入你的数据库连接串
pnpm db:migrate
pnpm dev
```

打开 http://127.0.0.1:3000

## 命令

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 启动开发服务器 |
| `pnpm build` | 生产构建 |
| `pnpm typecheck` | 类型检查 |
| `pnpm db:migrate` | 应用数据库迁移 |
| `pnpm db:generate` | 生成 Prisma Client |

## 致谢

本项目由 AI 主导开发，人类负责需求、密钥管理与验收。
开发约定见 [AGENTS.md](AGENTS.md)。
