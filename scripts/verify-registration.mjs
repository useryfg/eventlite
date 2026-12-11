// 报名接口验收脚本
//
// 用法：先启动服务，然后 node scripts/verify-registration.mjs
//   VERIFY_BASE_URL=http://127.0.0.1:3100 node scripts/verify-registration.mjs
//
// 覆盖 AGENTS.md 验收剧本的 ③④⑤⑧，外加 404 与限流旁路。
// 会在数据库里建临时活动（slug 以 verify- 开头），结束时自动删除。

import { config } from "dotenv";
config({ path: ".env.local" });

import pg from "pg";
import { randomUUID } from "node:crypto";

const { Client } = pg;

const BASE = process.env.VERIFY_BASE_URL ?? "http://127.0.0.1:3100";
const DAY = 24 * 60 * 60 * 1000;
const stamp = Date.now();

const client = new Client({ connectionString: process.env.DATABASE_URL });

let passed = 0;
let failed = 0;

function check(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.log(`  ✗ ${name}${detail ? `  →  ${detail}` : ""}`);
  }
}

async function post(slug, body, ip = "10.0.0.1") {
  const res = await fetch(`${BASE}/api/events/${slug}/register`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* 非 JSON 响应 */
  }
  return { status: res.status, json };
}

async function createEvent(slug, capacity, startsAt, status = "PUBLISHED") {
  const owner = await client.query("select id from users order by created_at limit 1");
  if (owner.rows.length === 0) {
    throw new Error("数据库里没有用户，请先执行 pnpm db:seed");
  }
  await client.query(
    `insert into events (id, slug, title, description, location, starts_at, capacity, status, owner_id, created_at)
     values ($1, $2, $3, '', '', $4, $5, $6, $7, now())`,
    [randomUUID(), slug, `验收用活动 ${slug}`, startsAt, capacity, status, owner.rows[0].id],
  );
}

async function countRegs(slug) {
  const r = await client.query(
    `select count(*)::int as n from registrations
     where event_id = (select id from events where slug = $1)`,
    [slug],
  );
  return r.rows[0].n;
}

async function main() {
  console.log(`\n目标服务: ${BASE}\n`);

  // 先确认服务活着
  try {
    const ping = await fetch(`${BASE}/`, { method: "GET" });
    if (!ping.ok) throw new Error(`HTTP ${ping.status}`);
  } catch (err) {
    console.error(`连不上服务：${err.message}`);
    console.error("请先启动服务，例如：node node_modules/next/dist/bin/next start -p 3100");
    process.exit(1);
  }

  await client.connect();

  const slugOk = `verify-ok-${stamp}`;
  const slugConc = `verify-conc-${stamp}`;
  const slugPast = `verify-past-${stamp}`;
  const slugTiny = `verify-tiny-${stamp}`;

  await createEvent(slugOk, 50, new Date(Date.now() + 3 * DAY));
  await createEvent(slugConc, 3, new Date(Date.now() + 3 * DAY));
  await createEvent(slugPast, 30, new Date(Date.now() - 2 * DAY));
  await createEvent(slugTiny, 1, new Date(Date.now() + 3 * DAY));

  // ── ③ 正常报名 ──
  console.log("③ 正常报名");
  const email = `alice-${stamp}@verify.local`;
  const r1 = await post(slugOk, { name: "Alice", email, phone: "13800000000" }, "10.1.0.1");
  check("返回 201", r1.status === 201, `实际 ${r1.status} ${JSON.stringify(r1.json)}`);
  check("返回 ticketCode", typeof r1.json?.ticketCode === "string" && r1.json.ticketCode.length > 0);
  const dbRow = await client.query(
    `select ticket_code from registrations where email = $1`,
    [email],
  );
  check("数据库中已落库", dbRow.rows.length === 1);
  check(
    "数据库中的 ticketCode 与返回值一致",
    dbRow.rows[0]?.ticket_code === r1.json?.ticketCode,
  );

  // ── ④ 重复邮箱 ──
  console.log("\n④ 同一邮箱重复报名");
  const r2 = await post(slugOk, { name: "Alice Again", email: email.toUpperCase() }, "10.1.0.2");
  check("返回 409", r2.status === 409, `实际 ${r2.status}`);
  check("错误码为 DUPLICATE", r2.json?.error === "DUPLICATE", JSON.stringify(r2.json));
  const dupCount = await client.query(
    `select count(*)::int as n from registrations where email = $1`,
    [email],
  );
  check("数据库里仍然只有 1 条", dupCount.rows[0].n === 1, `实际 ${dupCount.rows[0].n}`);

  // ── ⑤ 并发抢名额（最重要的一条） ──
  console.log("\n⑤ 容量 3 的活动，20 个并发请求");
  const N = 20;
  const results = await Promise.all(
    Array.from({ length: N }, (_, i) =>
      post(
        slugConc,
        { name: `并发用户 ${i}`, email: `race-${i}-${stamp}@verify.local` },
        `10.2.0.${i + 1}`,
      ),
    ),
  );
  const ok201 = results.filter((r) => r.status === 201).length;
  const full409 = results.filter((r) => r.status === 409 && r.json?.error === "FULL").length;
  const others = N - ok201 - full409;

  check(`${N} 个并发请求中恰好 3 个成功`, ok201 === 3, `实际成功 ${ok201} 个`);
  check("其余 17 个返回 409 FULL", full409 === 17, `实际 ${full409} 个（其他 ${others} 个）`);
  const concCount = await countRegs(slugConc);
  check("数据库里恰好 3 条记录（没超员）", concCount === 3, `实际 ${concCount} 条`);

  const codes = await client.query(
    `select ticket_code from registrations
     where event_id = (select id from events where slug = $1)`,
    [slugConc],
  );
  const uniqueCodes = new Set(codes.rows.map((r) => r.ticket_code));
  check("3 张票的 ticketCode 互不相同", uniqueCodes.size === 3, `实际 ${uniqueCodes.size} 个唯一值`);

  // ── ⑧ 活动已开始 ──
  console.log("\n⑧ 活动已开始后报名");
  const r3 = await post(slugPast, { name: "迟到的人", email: `late-${stamp}@verify.local` }, "10.3.0.1");
  check("返回 400", r3.status === 400, `实际 ${r3.status}`);
  check("错误码为 STARTED", r3.json?.error === "STARTED", JSON.stringify(r3.json));

  // ── 名额已满 ──
  console.log("\n⑥ 名额满后继续报名");
  const first = await post(slugTiny, { name: "第一个", email: `one-${stamp}@verify.local` }, "10.4.0.1");
  const second = await post(slugTiny, { name: "第二个", email: `two-${stamp}@verify.local` }, "10.4.0.2");
  check("第 1 个报名成功 201", first.status === 201, `实际 ${first.status}`);
  check("第 2 个返回 409 FULL", second.status === 409 && second.json?.error === "FULL", JSON.stringify(second.json));

  // ── 不存在的活动 ──
  console.log("\n⑦ 不存在的活动");
  const r4 = await post(`verify-nope-${stamp}`, { name: "X", email: `x-${stamp}@verify.local` }, "10.5.0.1");
  check("返回 404", r4.status === 404, `实际 ${r4.status}`);

  // ── 参数校验 ──
  console.log("\n⑨ 参数校验");
  const r5 = await post(slugOk, { name: "", email: "not-an-email" }, "10.6.0.1");
  check("无效参数返回 400", r5.status === 400, `实际 ${r5.status}`);
  check("错误码为 VALIDATION", r5.json?.error === "VALIDATION", JSON.stringify(r5.json));

  // ── 收尾 ──
  await client.query(`delete from events where slug like 'verify-%'`);

  console.log(`\n${"=".repeat(46)}`);
  console.log(`  通过 ${passed}   失败 ${failed}`);
  console.log(`${"=".repeat(46)}\n`);

  await client.end();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (err) => {
  console.error("\n脚本出错:", err);
  try {
    await client.query(`delete from events where slug like 'verify-%'`);
    await client.end();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
