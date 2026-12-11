import { NextResponse, type NextRequest } from "next/server";
import { registerSchema } from "@/lib/validation";
import { registerForEvent, RegisterError } from "@/lib/registration";
import { rateLimit } from "@/lib/rate-limit";

// pg 驱动需要 Node 运行时，不能用 Edge
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS_BY_CODE: Record<string, number> = {
  NOT_FOUND: 404,
  NOT_OPEN: 400,
  STARTED: 400,
  FULL: 409,
  DUPLICATE: 409,
};

function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0];
    if (first) return first.trim();
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;

  const ip = clientIp(req);
  const limit = rateLimit(`register:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMITED",
        message: "操作太频繁，请稍后再试",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON", message: "请求体不是合法 JSON" },
      { status: 400 },
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: "VALIDATION",
        message: first?.message ?? "表单填写有误",
        field: first?.path?.join("."),
      },
      { status: 400 },
    );
  }

  try {
    const reg = await registerForEvent(slug, parsed.data);
    return NextResponse.json(
      { ok: true, id: reg.id, ticketCode: reg.ticketCode },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof RegisterError) {
      return NextResponse.json(
        { ok: false, error: err.code, message: err.message },
        { status: STATUS_BY_CODE[err.code] ?? 400 },
      );
    }
    console.error("[register] 未预期错误:", err);
    return NextResponse.json(
      { ok: false, error: "INTERNAL", message: "服务器开小差了，请稍后重试" },
      { status: 500 },
    );
  }
}
