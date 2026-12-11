import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createEventSchema } from "@/lib/validation";
import { generateSlug } from "@/lib/slug";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "请先登录" },
      { status: 401 },
    );
  }

  const limit = rateLimit(`create-event:${clientIp(req)}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: "创建太频繁，请稍后再试" },
      { status: 429 },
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

  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { ok: false, message: first?.message ?? "表单填写有误", field: first?.path?.join(".") },
      { status: 400 },
    );
  }

  const { slug: rawSlug, ...data } = parsed.data;

  // 用户没填就自动生成；填了就检查是否被占用
  let slug = rawSlug;
  if (!slug) {
    slug = generateSlug();
  } else {
    const taken = await prisma.event.findUnique({ where: { slug } });
    if (taken) {
      return NextResponse.json(
        { ok: false, message: "这个链接标识已被占用，请换一个", field: "slug" },
        { status: 409 },
      );
    }
  }

  try {
    const event = await prisma.event.create({
      data: { ...data, slug, ownerId: user.id },
      select: { id: true, slug: true },
    });
    return NextResponse.json(
      { ok: true, id: event.id, slug: event.slug },
      { status: 201 },
    );
  } catch (err) {
    // 自动生成的 slug 极小概率撞车，或并发下自定义 slug 撞车
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: unknown }).code === "P2002"
    ) {
      return NextResponse.json(
        { ok: false, message: "链接标识已被占用，请换一个", field: "slug" },
        { status: 409 },
      );
    }
    console.error("[create-event] 未预期错误:", err);
    return NextResponse.json(
      { ok: false, message: "创建失败，请稍后重试" },
      { status: 500 },
    );
  }
}
