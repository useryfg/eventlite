// 签到与统计验收脚本
//
// 用法：先启动服务，然后 node scripts/verify-checkin.mjs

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

  const demo = await login("demo@eventlite.local", "demo1234", "10.60.0.1");
  check("demo 登录成功", demo.res.status === 200, `实际 ${demo.res.status}`);

  // ── 建活动并报名两人 ──
  const slug = `verify-checkin-${stamp}`;
  const createRes = await fetch(`${BASE}/api/events`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.60.0.2",
    },
    body: JSON.stringify({
      title: "签到验收活动",
      startsAt: new Date(Date.now() + 2 * DAY).toISOString(),
      capacity: 10,
      status: "PUBLISHED",
      slug,
    }),
  });
  const created = await createRes.json();
  check("创建活动 201", createRes.status === 201, JSON.stringify(created));

  const codes = [];
  for (let i = 0; i < 2; i += 1) {
    const r = await fetch(`${BASE}/api/events/${slug}/register`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": `10.60.1.${i + 1}`,
      },
      body: JSON.stringify({
        name: `签到用户${i + 1}`,
        email: `checkin-${i}-${stamp}@verify.local`,
      }),
    });
    const d = await r.json();
    codes.push(d.ticketCode);
  }
  check("两人报名成功", codes.every((c) => typeof c === "string" && c.length > 0));

  // ── 未登录签到 ──
  console.log("\n签到");
  const anon = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.60.2.1" },
    body: JSON.stringify({ code: codes[0] }),
  });
  check("未登录签到 → 401", anon.status === 401, `实际 ${anon.status}`);

  // ── 首次签到 ──
  const first = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.60.2.2",
    },
    body: JSON.stringify({ code: codes[0] }),
  });
  const firstJson = await first.json();
  check("首次签到 200", first.status === 200, `实际 ${first.status}`);
  check("返回 alreadyCheckedIn=false", firstJson.alreadyCheckedIn === false);

  const dbRow = await client.query(
    `select checked_in_at from registrations where ticket_code = $1`,
    [codes[0]],
  );
  check("数据库已写入签到时间", dbRow.rows[0]?.checked_in_at !== null);

  // ── 重复签到 ──
  const again = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.60.2.3",
    },
    body: JSON.stringify({ code: codes[0] }),
  });
  const againJson = await again.json();
  check("重复签到 200", again.status === 200, `实际 ${again.status}`);
  check("返回 alreadyCheckedIn=true", againJson.alreadyCheckedIn === true);

  // ── 粘贴整条票据链接也能识别 ──
  const asLink = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.60.2.4",
    },
    body: JSON.stringify({ code: `http://127.0.0.1:3100/e/${slug}/ticket/${codes[1]}` }),
  });
  check("从票据链接中提取票码成功", asLink.status === 200, `实际 ${asLink.status}`);

  // ── 错误票码 ──
  const wrong = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: demo.cookie,
      "x-forwarded-for": "10.60.2.5",
    },
    body: JSON.stringify({ code: randomUUID() }),
  });
  check("不存在的票码 → 404", wrong.status === 404, `实际 ${wrong.status}`);

  // ── 别的活动的票不能在这个活动签到 ──
  const foreign = await client.query(
    `select r.ticket_code from registrations r
     join events e on e.id = r.event_id
     where e.slug = 'product-review' limit 1`,
  );
  if (foreign.rows[0]?.ticket_code) {
    const cross = await fetch(`${BASE}/api/events/${slug}/checkin`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: demo.cookie,
        "x-forwarded-for": "10.60.2.6",
      },
      body: JSON.stringify({ code: foreign.rows[0].ticket_code }),
    });
    check("跨活动票码 → 404", cross.status === 404, `实际 ${cross.status}`);
  }

  // ── 访问上报 ──
  console.log("\n访问统计");
  const view = await fetch(`${BASE}/api/events/${slug}/view`, {
    method: "POST",
    headers: { referer: "https://mp.weixin.qq.com/s/abc" },
  });
  check("访问上报 200", view.status === 200, `实际 ${view.status}`);
  const views = await client.query(
    `select referrer from event_views
     where event_id = (select id from events where slug = $1)`,
    [slug],
  );
  check("来源被记录为域名", views.rows[0]?.referrer === "mp.weixin.qq.com", JSON.stringify(views.rows));

  // ── 统计页 ──
  const statsPage = await fetch(`${BASE}/dashboard/events/${created.id}/stats`, {
    headers: { cookie: demo.cookie },
  });
  const statsHtml = await statsPage.text();
  check("统计页 200", statsPage.status === 200, `实际 ${statsPage.status}`);
  check("含报名趋势区块", statsHtml.includes("报名趋势"));
  check("含访问来源区块", statsHtml.includes("访问来源"));
  check("含签到率", statsHtml.includes("签到率"));

  // ── 归属 403 ──
  const otherEmail = `verify-checkin-b-${stamp}@verify.local`;
  const hash = await bcrypt.hash("other-pass-123", 10);
  await client.query(
    `insert into users (id, email, name, password, created_at) values ($1,$2,$3,$4, now())`,
    [randomUUID(), otherEmail, "签到验收用户B", hash],
  );
  const other = await login(otherEmail, "other-pass-123", "10.60.3.1");

  const forbiddenCheckin = await fetch(`${BASE}/api/events/${slug}/checkin`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: other.cookie,
      "x-forwarded-for": "10.60.3.2",
    },
    body: JSON.stringify({ code: codes[1] }),
  });
  check("B 为 A 的活动签到 → 403", forbiddenCheckin.status === 403, `实际 ${forbiddenCheckin.status}`);

  const forbiddenStats = await fetch(`${BASE}/dashboard/events/${created.id}/stats`, {
    headers: { cookie: other.cookie },
  });
  const forbiddenHtml = await forbiddenStats.text();
  check("B 看 A 的统计页 → 403", forbiddenHtml.includes("403"));

  // ── 收尾 ──
  await client.query(`delete from events where slug like 'verify-%'`);
  await client.query(`delete from users where email like 'verify-checkin-b-%@verify.local'`);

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
    await client.query(`delete from users where email like 'verify-checkin-b-%@verify.local'`);
    await client.end();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
