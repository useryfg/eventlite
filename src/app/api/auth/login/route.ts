import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const limit = rateLimit(`login:${ip}`, 10, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: "尝试次数过多，请稍后再试" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "请求体不是合法 JSON" },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "表单填写有误" },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  // 用户不存在与密码错误返回同一句话，避免泄露账号是否注册过
  const ok = user
    ? await bcrypt.compare(parsed.data.password, user.password)
    : false;

  if (!user || !ok) {
    return NextResponse.json(
      { ok: false, message: "邮箱或密码不正确" },
      { status: 401 },
    );
  }

  await createSession(user.id);
  return NextResponse.json({ ok: true, name: user.name });
}
