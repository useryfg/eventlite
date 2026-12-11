// 认证与后台验收脚本
//
// 用法：先启动服务，然后 node scripts/verify-auth.mjs
// 覆盖 AGENTS.md 验收剧本的 ⑥（未登录跳转）与 ⑦（用户间数据隔离）。

import { config } from "dotenv";
config({ path: ".env.local" });

import pg from "pg";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";

const { Client } = pg;

const BASE = process.env.VERIFY_BASE_URL ?? "http://127.0.0.1:3100";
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

function extractSession(res) {
  const cookies = typeof res.headers.getSetCookie === "function"
    ? res.headers.getSetCookie()
    : [res.headers.get("set-cookie")].filter(Boolean);
  for (const raw of cookies) {
    const m = /eventlite_session=([^;]*)/.exec(raw);
    if (m) return { cookie: `eventlite_session=${m[1]}`, raw };
  }
  return null;
}

async function login(email, password, ip) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ email, password }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* ignore */
  }
  return { res, json, session: extractSession(res) };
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

  // ── ⑥ 未登录访问后台 ──
  console.log("⑥ 未登录访问 /dashboard");
  const anon = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
  check(
    "被重定向（3xx）",
    [301, 302, 303, 307, 308].includes(anon.status),
    `实际 ${anon.status}`,
  );
  const loc = anon.headers.get("location") ?? "";
  check("重定向目标是 /login", loc.includes("/login"), loc);

  // ── 错误密码 ──
  console.log("\n登录：错误密码");
  const bad = await login("demo@eventlite.local", "wrong-password", "10.40.0.1");
  check("返回 401", bad.res.status === 401, `实际 ${bad.res.status}`);
  check("没有下发会话 Cookie", bad.session === null);

  // ── 正确密码 ──
  console.log("\n登录：正确密码");
  const good = await login("demo@eventlite.local", "demo1234", "10.40.0.2");
  check("返回 200", good.res.status === 200, `实际 ${good.res.status} ${JSON.stringify(good.json)}`);
  check("下发了会话 Cookie", good.session !== null);
  check(
    "Cookie 带 HttpOnly",
    good.session?.raw?.toLowerCase().includes("httponly") ?? false,
    good.session?.raw ?? "",
  );
  check(
    "Cookie 带 SameSite",
    good.session?.raw?.toLowerCase().includes("samesite") ?? false,
  );

  // ── 带 Cookie 访问后台 ──
  console.log("\n已登录访问 /dashboard");
  const dash = await fetch(`${BASE}/dashboard`, {
    headers: { cookie: good.session.cookie },
    redirect: "manual",
  });
  check("返回 200（不再跳转）", dash.status === 200, `实际 ${dash.status}`);
  const dashHtml = await dash.text();
  check("页面含「我的活动」", dashHtml.includes("我的活动"));
  check("列出自己创建的活动", dashHtml.includes("AI 实践分享会"));

  // ── ⑦ 用户间隔离 ──
  console.log("\n⑦ 用户 A 看不到用户 B 的活动");
  const tempEmail = `verify-other-${Date.now()}@verify.local`;
  const tempId = randomUUID();
  const hash = await bcrypt.hash("other-pass-123", 10);
  await client.query(
    `insert into users (id, email, name, password, created_at)
     values ($1, $2, $3, $4, now())`,
    [tempId, tempEmail, "验收用户B", hash],
  );

  const other = await login(tempEmail, "other-pass-123", "10.40.0.3");
  check("B 登录成功", other.res.status === 200, `实际 ${other.res.status}`);

  const otherDash = await fetch(`${BASE}/dashboard`, {
    headers: { cookie: other.session.cookie },
    redirect: "manual",
  });
  const otherHtml = await otherDash.text();
  check(
    "B 的后台看不到 A 的活动",
    !otherHtml.includes("AI 实践分享会"),
    "页面里出现了别的用户的活动",
  );
  check("B 的后台是空的", otherHtml.includes("还没有活动"));

  // ── 退出 ──
  console.log("\n退出登录");
  const out = await fetch(`${BASE}/api/auth/logout`, {
    method: "POST",
    headers: { cookie: good.session.cookie },
  });
  check("退出接口返回 200", out.status === 200, `实际 ${out.status}`);
  const clearCookie = extractSession(out)?.raw ?? out.headers.get("set-cookie") ?? "";
  check(
    "清除了会话 Cookie",
    /eventlite_session=;|Max-Age=0|max-age=0/i.test(clearCookie),
    clearCookie,
  );

  // ── 收尾 ──
  await client.query(`delete from users where email like 'verify-other-%@verify.local'`);

  console.log(`\n${"=".repeat(46)}`);
  console.log(`  通过 ${passed}   失败 ${failed}`);
  console.log(`${"=".repeat(46)}\n`);

  await client.end();
  process.exit(failed === 0 ? 0 : 1);
}

main().catch(async (err) => {
  console.error("\n脚本出错:", err);
  try {
    await client.query(`delete from users where email like 'verify-other-%@verify.local'`);
    await client.end();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
