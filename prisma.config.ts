import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma CLI 是独立进程，不会像 Next.js 那样自动加载 .env.local
// 必须显式指定，否则迁移时读不到连接串
config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },

  datasource: {
    // 迁移必须走直连（端口 5432）
    // Supabase 的连接池（6543）基于 PgBouncer，不支持 DDL 与事务性迁移
    //
    // 用 ?? 兜底是为了让 `prisma generate` 在 Vercel 这类
    // 还没配好环境变量的干净环境里也能跑通 —— 它不需要连数据库。
    // 真正执行迁移时如果 URL 为空会立即报错，不会被静默忽略。
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
