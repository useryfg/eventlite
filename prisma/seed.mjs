// 演示数据。可重复执行，不会产生重复记录。
// 用法：pnpm db:seed
import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaPg } from "@prisma/adapter-pg";
// @prisma/client 是 CommonJS 包，ESM 环境下必须走默认导入
import prismaPkg from "@prisma/client";
const { PrismaClient } = prismaPkg;
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

const DEMO_EMAIL = "demo@eventlite.local";
const DEMO_PASSWORD = "demo1234";

async function main() {
  // ── 演示账号 ──
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, name: "演示用户", password: passwordHash },
  });
  console.log(`用户  ${user.email}  (密码 ${DEMO_PASSWORD})`);

  // ── 活动 ──
  const events = [
    {
      slug: "ai-sharing",
      title: "AI 实践分享会",
      description: "三个人讲各自用 AI 做的小工具，最后 20 分钟自由讨论。",
      location: "线上 · 腾讯会议",
      startsAt: new Date(now + 3 * DAY),
      capacity: 3,
      status: "PUBLISHED",
    },
    {
      slug: "product-review",
      title: "产品方案评审",
      description: "评审下季度三个方向的可行性，请提前看材料。",
      location: "会议室 A",
      startsAt: new Date(now + 7 * DAY),
      capacity: 50,
      status: "PUBLISHED",
    },
    {
      slug: "reading-club-past",
      title: "上期读书会（已结束）",
      description: "用于验证「活动已开始则不能报名」这条规则。",
      location: "图书馆 2 楼",
      startsAt: new Date(now - 2 * DAY),
      capacity: 30,
      status: "PUBLISHED",
    },
    {
      slug: "draft-event",
      title: "还没发布的活动",
      description: "草稿状态，不应出现在公开列表里。",
      location: "",
      startsAt: new Date(now + 30 * DAY),
      capacity: 100,
      status: "DRAFT",
    },
  ];

  for (const e of events) {
    const created = await prisma.event.upsert({
      where: { slug: e.slug },
      update: {},
      create: { ...e, ownerId: user.id },
    });
    console.log(`活动  ${created.slug.padEnd(20)} 容量 ${created.capacity}`);
  }

  // ── 给「产品方案评审」塞几条报名 ──
  const target = await prisma.event.findUnique({
    where: { slug: "product-review" },
  });

  if (target) {
    const people = [
      { name: "张伟", email: "zhangwei@example.com", phone: "13800000001" },
      { name: "李娜", email: "lina@example.com", phone: "13800000002" },
      { name: "王强", email: "wangqiang@example.com", phone: "" },
    ];

    for (const p of people) {
      await prisma.registration.upsert({
        where: {
          eventId_email: { eventId: target.id, email: p.email },
        },
        update: {},
        create: {
          eventId: target.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          ticketCode: randomUUID(),
        },
      });
    }
    console.log(`报名  product-review 已写入 ${people.length} 条`);
  }

  const counts = {
    users: await prisma.user.count(),
    events: await prisma.event.count(),
    registrations: await prisma.registration.count(),
  };
  console.log(
    `\n总计  users=${counts.users}  events=${counts.events}  registrations=${counts.registrations}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
