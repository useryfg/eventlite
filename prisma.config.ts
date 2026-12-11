import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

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
    url: env("DIRECT_URL"),
  },
});
