// 后台管理验收脚本
//
// 用法：先启动服务，然后 node scripts/verify-admin.mjs
// 覆盖：创建活动、slug 冲突、报名者列表搜索、CSV 导出、归属 403。

import { config } from "dotenv";
config({ path: ".env.local" });

import pg from "pg";
import bcrypt from "bcryptjs";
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

function sessionOf(res) {
  const list =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [res.headers.get("set-cookie")].filter(Boolean);
  for (const raw of list) {
    const m = /eventlite_session=([^;]*)/.exec(raw);
    if (m && m[1]) return `eventlite_session=${m[1]}`;
  }
  return null;
}

async function login(email, password, ip) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ email, password }),
  });
  return { res, cookie: sessionOf(res) };
}

async function main() {
  console.log(`\n目标服务: ${BASE}\n`);

  try {
    const ping = await fetch(`${BASE}/`, { method: "GET" });
    if (!ping.ok) throw new Error(`HTTP ${ping.status}`);
  } catch (err) {
    console.error(`连不上服务：${err.message}`);
    process.exit(1);
  }

  await client.connect();

  // ── 未登录创建 ──
  console.log("未登录创建活动");
  const anonCreate = await fetch(`${BASE}/api/events`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.50.0.1" },
    body: JSON.stringify({ title: "x", startsAt: new Date().toISOString(), capacity: 1 }),
  });
  check("返回 401", anonCreate.status === 401, `实际 ${anonCreate.status}`);

  // ── 登录 ──
  const demo = await login("demo@eventlite.local", "demo1234", "10.50.0.2");
  check("demo 登录成功", demo.res.status === 200, `实际 ${demo.res.status}`);

  // ── 创建活动 ──
  console.log("\n创建活动");
  const slug = `verify-admin-${stamp}`;
  const createRes = await fetch(`${BASE}/api/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.50.0.3",
    },
    body: JSON.stringify({
      title: "验收用活动",
      description: "由脚本创建，结束时删除",
      location: "脚本里",
      startsAt: new Date(Date.now() + 5 * DAY).toISOString(),
      capacity: 10,
      status: "PUBLISHED",
      slug,
    }),
  });
  const created = await createRes.json();
  check("返回 201", createRes.status === 201, `实际 ${createRes.status} ${JSON.stringify(created)}`);
  check("返回了 id 与 slug", Boolean(created.id && created.slug));

  const eventId = created.id;

  // ── 公开页可访问 ──
  const publicPage = await fetch(`${BASE}/e/${slug}`);
  check("新活动公开页可访问", publicPage.status === 200, `实际 ${publicPage.status}`);

  // ── slug 冲突 ──
  console.log("\nslug 冲突");
  const dup = await fetch(`${BASE}/api/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.50.0.4",
    },
    body: JSON.stringify({
      title: "撞名的活动",
      startsAt: new Date(Date.now() + 5 * DAY).toISOString(),
      capacity: 10,
      slug,
    }),
  });
  check("返回 409", dup.status === 409, `实际 ${dup.status}`);

  // ── 造两条报名，供搜索与导出用 ──
  for (const [i, person] of [
    { name: "验收甲", email: `admin-a-${stamp}@verify.local` },
    { name: "验收乙", email: `admin-b-${stamp}@verify.local` },
  ].entries()) {
    await fetch(`${BASE}/api/events/${slug}/register`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `10.50.1.${i + 1}`,
      },
      body: JSON.stringify(person),
    });
  }

  // ── CSV 导出（本人） ──
  console.log("\nCSV 导出");
  const exportRes = await fetch(`${BASE}/api/events/${slug}/export`, {
    headers: { cookie: demo.cookie },
  });
  // 注意：Response.text() 的 UTF-8 解码会剥掉 BOM，必须查原始字节
  const exportBytes = new Uint8Array(await exportRes.arrayBuffer());
  const csv = new TextDecoder("utf-8").decode(exportBytes);
  check("返回 200", exportRes.status === 200, `实际 ${exportRes.status}`);
  check(
    "Content-Type 是 CSV",
    (exportRes.headers.get("content-type") ?? "").includes("text/csv"),
  );
  check(
    "带 BOM（Excel 中文不乱码）",
    exportBytes[0] === 0xef && exportBytes[1] === 0xbb && exportBytes[2] === 0xbf,
    `前三字节 ${[...exportBytes.slice(0, 3)].map((b) => b.toString(16)).join(" ")}`,
  );
  check("含表头", csv.includes("姓名") && csv.includes("邮箱") && csv.includes("票码"));
  check("含两条报名数据", csv.includes("验收甲") && csv.includes("验收乙"));
  check(
    "带 Content-Disposition 附件名",
    (exportRes.headers.get("content-disposition") ?? "").includes("attachment"),
  );

  // ── 搜索结果 ──
  console.log("\n报名者搜索");
  const searchPage = await fetch(`${BASE}/dashboard/events/${eventId}?q=验收甲`, {
    headers: { cookie: demo.cookie },
  });
  const searchHtml = await searchPage.text();
  check("搜索页返回 200", searchPage.status === 200, `实际 ${searchPage.status}`);
  check("命中「验收甲」", searchHtml.includes("验收甲"));
  check("未命中「验收乙」", !searchHtml.includes("验收乙"));

  // ── 归属校验 ⑦ ──
  console.log("\n归属校验（用户 B 访问 A 的活动）");
  const otherEmail = `verify-admin-b-${stamp}@verify.local`;
  const otherId = randomUUID();
  const hash = await bcrypt.hash("other-pass-123", 10);
  await client.query(
    `insert into users (id, email, name, password, created_at) values ($1,$2,$3,$4, now())`,
    [otherId, otherEmail, "后台验收用户B", hash],
  );
  const other = await login(otherEmail, "other-pass-123", "10.50.0.9");
  check("B 登录成功", other.res.status === 200, `实际 ${other.res.status}`);

  const forbidden = await fetch(`${BASE}/api/events/${slug}/export`, {
    headers: { cookie: other.cookie },
  });
  check("B 导出 A 的活动 → 403", forbidden.status === 403, `实际 ${forbidden.status}`);

  const forbiddenPage = await fetch(`${BASE}/dashboard/events/${eventId}`, {
    headers: { cookie: other.cookie },
  });
  const forbiddenHtml = await forbiddenPage.text();
  check(
    "B 打开 A 的活动管理页 → 看到 403",
    forbiddenHtml.includes("403"),
    "页面没有出现 403 提示",
  );

  // ── 未登录导出 ──
  const anonExport = await fetch(`${BASE}/api/events/${slug}/export`);
  check("未登录导出 → 401", anonExport.status === 401, `实际 ${anonExport.status}`);

  // ── 收尾 ──
  await client.query(`delete from events where slug like 'verify-%'`);
  await client.query(`delete from users where email like 'verify-admin-b-%@verify.local'`);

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
    await client.query(`delete from users where email like 'verify-admin-b-%@verify.local'`);
    await client.end();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
