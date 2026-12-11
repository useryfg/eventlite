import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 扫码签到。
 * 只有活动创建者能调用；重复签到视为成功但不覆盖首次签到时间。
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "请先登录" },
      { status: 401 },
    );
  }

  const limit = rateLimit(`checkin:${clientIp(req)}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: "操作太频繁，请稍后再试" },
      { status: 429 },
    );
  }

  const { slug } = await ctx.params;

  const event = await prisma.event.findUnique({
    where: { slug },
    select: { id: true, ownerId: true, title: true },
  });

  if (!event) {
    return NextResponse.json(
      { ok: false, message: "活动不存在" },
      { status: 404 },
    );
  }

  if (event.ownerId !== user.id) {
    return NextResponse.json(
      { ok: false, message: "无权为该活动签到" },
      { status: 403 },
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

  const rawCode =
    typeof body === "object" && body !== null && "code" in body
      ? String((body as { code?: unknown }).code ?? "")
      : "";

  // 允许直接粘贴整条票据链接，从中提取票码
  const match = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(
    rawCode,
  );
  const code = (match?.[1] ?? rawCode).trim();

  if (!code) {
    return NextResponse.json(
      { ok: false, message: "请提供票码" },
      { status: 400 },
    );
  }

  const registration = await prisma.registration.findFirst({
    where: { ticketCode: code, eventId: event.id },
    select: {
      id: true,
      name: true,
      email: true,
      checkedInAt: true,
      status: true,
    },
  });

  if (!registration) {
    return NextResponse.json(
      { ok: false, message: "没有找到这张票，可能不属于本活动" },
      { status: 404 },
    );
  }

  if (registration.status === "CANCELLED") {
    return NextResponse.json(
      { ok: false, message: "这张票已取消，不能签到" },
      { status: 400 },
    );
  }

  if (registration.checkedInAt) {
    return NextResponse.json({
      ok: true,
      alreadyCheckedIn: true,
      name: registration.name,
      email: registration.email,
      checkedInAt: registration.checkedInAt,
    });
  }

  const updated = await prisma.registration.update({
    where: { id: registration.id },
    data: { checkedInAt: new Date() },
    select: { checkedInAt: true },
  });

  return NextResponse.json({
    ok: true,
    alreadyCheckedIn: false,
    name: registration.name,
    email: registration.email,
    checkedInAt: updated.checkedInAt,
  });
}
