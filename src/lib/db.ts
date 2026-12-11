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
      "缺少环境变量 DATABASE_URL。请确认 .env.local（本地）或 Vercel 环境变量（线上）已配置。",
    );
  }

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

// 开发环境下 Next.js 的热重载会反复执行模块，用全局变量避免连接泄漏
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveClient(): PrismaClient {
  const existing = globalForPrisma.prisma;
  if (existing) return existing;

  const client = createPrismaClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
}

/**
 * 惰性代理：导入本模块时**不**连接数据库，首次真正执行查询才初始化。
 *
 * 这样 `next build` 在收集 page data 时 import 到本模块不会抛异常 ——
 * 构建环境本来就不该依赖数据库是否可连。
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = resolveClient();
    const value = Reflect.get(client, prop, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  },
});
