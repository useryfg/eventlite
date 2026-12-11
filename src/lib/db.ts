import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

/**
 * Prisma 7 起不再内置 Rust 查询引擎，必须显式提供驱动适配器。
 * 使用 Supabase 连接池地址（端口 6543），否则 Serverless 环境会打满连接数。
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "缺少环境变量 DATABASE_URL。请确认项目根目录的 .env.local 已填写。",
    );
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

// 开发环境下 Next.js 的热重载会反复执行模块，用全局变量避免连接泄漏
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
