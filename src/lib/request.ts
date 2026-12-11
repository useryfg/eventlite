import type { NextRequest } from "next/server";

/** 取客户端 IP，用于限流。Vercel 会在 x-forwarded-for 里放真实来源。 */
export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0];
    if (first) return first.trim();
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}
