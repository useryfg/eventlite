import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** CSV 字段转义：含逗号、引号、换行的一律加引号并把内部引号翻倍 */
function cell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatTime(date: Date | null): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(/\//g, "-");
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "请先登录" },
      { status: 401 },
    );
  }

  const { slug } = await ctx.params;

  const event = await prisma.event.findUnique({
    where: { slug },
    select: { id: true, slug: true, ownerId: true },
  });

  if (!event) {
    return NextResponse.json(
      { ok: false, message: "活动不存在" },
      { status: 404 },
    );
  }

  // 归属校验 —— 对应验收剧本 ⑦
  if (event.ownerId !== user.id) {
    return NextResponse.json(
      { ok: false, message: "无权访问该活动" },
      { status: 403 },
    );
  }

  const rows = await prisma.registration.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "asc" },
    select: {
      name: true,
      email: true,
      phone: true,
      ticketCode: true,
      status: true,
      createdAt: true,
      checkedInAt: true,
    },
  });

  const header = [
    "姓名",
    "邮箱",
    "手机号",
    "报名时间",
    "签到时间",
    "票码",
    "状态",
  ];

  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        cell(r.name),
        cell(r.email),
        cell(r.phone),
        cell(formatTime(r.createdAt)),
        cell(formatTime(r.checkedInAt)),
        cell(r.ticketCode),
        cell(r.status),
      ].join(","),
    );
  }

  // 前置 BOM，否则 Excel 打开中文会乱码
  const csv = `\uFEFF${lines.join("\r\n")}\r\n`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="registrations-${event.slug}.csv"`,
      "cache-control": "no-store",
    },
  });
}
