import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 记录一次公开页访问。
 * 由浏览器端在页面挂载后上报，因此 SSR、爬虫、curl 都不会污染统计。
 */
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;

  const event = await prisma.event.findUnique({
    where: { slug },
    select: { id: true, status: true },
  });

  if (!event || event.status !== "PUBLISHED") {
    // 静默失败即可，访问统计不该影响页面
    return NextResponse.json({ ok: false }, { status: 204 });
  }

  // 只保留来源域名，不存完整 URL，减少隐私面
  let referrer = "";
  const raw = req.headers.get("referer") ?? "";
  if (raw) {
    try {
      const host = new URL(raw).hostname.replace(/^www\./, "");
      // 站内跳转不算来源。不能只信 req.nextUrl.hostname：
      // 在反向代理 / 容器里它可能是 localhost，而浏览器地址是 127.0.0.1 或正式域名，
      // 会导致站内跳转被误记成外部来源。
      const selfHosts = new Set(
        [
          req.nextUrl.hostname,
          (req.headers.get("host") ?? "").split(":")[0],
          (req.headers.get("x-forwarded-host") ?? "")
            .split(",")[0]
            ?.trim()
            .split(":")[0],
        ]
          .map((h) => (h ?? "").replace(/^www\./, ""))
          .filter(Boolean),
      );
      if (host && !selfHosts.has(host)) referrer = host;
    } catch {
      /* ignore */
    }
  }

  await prisma.eventView.create({ data: { eventId: event.id, referrer } });
  return NextResponse.json({ ok: true });
}
