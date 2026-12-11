import Link from "next/link";
import { prisma } from "@/lib/db";

// 不在构建期预渲染：构建环境不应依赖数据库连通性
export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function Home() {
  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { startsAt: "asc" },
    include: { _count: { select: { registrations: true } } },
  });

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <header className="mb-10 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">EventLite</h1>
          <p className="mt-2 text-slate-400">正在进行和即将开始的活动</p>
        </div>
        <Link
          href="/login"
          className="rounded-lg border border-slate-800 px-3 py-1.5 text-sm text-slate-400 transition hover:border-slate-700 hover:text-slate-200"
        >
          登录
        </Link>
      </header>

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-slate-500">
          还没有已发布的活动
        </div>
      ) : (
        <ul className="space-y-3">
          {events.map((event) => {
            const left = event.capacity - event._count.registrations;
            const started = event.startsAt.getTime() < Date.now();

            return (
              <li key={event.id}>
                <Link
                  href={`/e/${event.slug}`}
                  className="block rounded-xl border border-slate-800 bg-slate-900/40 p-5 transition hover:border-slate-700 hover:bg-slate-900/70"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-slate-100">
                        {event.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {dateFmt.format(event.startsAt)}
                        {event.location ? ` · ${event.location}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      {started ? (
                        <span className="text-xs text-slate-500">已结束</span>
                      ) : left > 0 ? (
                        <span className="text-xs text-emerald-400">
                          余 {left} 位
                        </span>
                      ) : (
                        <span className="text-xs text-amber-400">已满</span>
                      )}
                      <p className="mt-1 text-xs text-slate-600">
                        {event._count.registrations}/{event.capacity}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-12 text-xs text-slate-600">
        数据来自 Supabase PostgreSQL · 共 {events.length} 个已发布活动
      </p>
    </main>
  );
}
