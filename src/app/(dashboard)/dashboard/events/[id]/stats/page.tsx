import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { SourceChart, TrendChart } from "@/components/stats-charts";

export const dynamic = "force-dynamic";

const TREND_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const dayKeyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayKey(date: Date): string {
  return dayKeyFmt.format(date);
}

export default async function StatsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      capacity: true,
      ownerId: true,
    },
  });

  if (!event) notFound();

  if (event.ownerId !== user.id) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-10 text-center">
        <p className="text-lg font-semibold text-red-300">403 · 无权访问</p>
        <p className="mt-2 text-sm text-red-400/80">你不能查看别人的活动统计。</p>
        <Link href="/dashboard" className="mt-6 inline-block text-sm text-slate-400 hover:text-slate-200">
          ← 返回我的活动
        </Link>
      </div>
    );
  }

  const [registrations, views] = await Promise.all([
    prisma.registration.findMany({
      where: { eventId: event.id },
      select: { createdAt: true, checkedInAt: true },
    }),
    prisma.eventView.findMany({
      where: { eventId: event.id },
      select: { referrer: true },
    }),
  ]);

  const total = registrations.length;
  const checkedIn = registrations.filter((r) => r.checkedInAt !== null).length;
  const checkinRate = total === 0 ? 0 : Math.round((checkedIn / total) * 100);
  const fillRate = Math.min(100, Math.round((total / event.capacity) * 100));

  // 近 14 天报名趋势
  const buckets = new Map<string, number>();
  for (const r of registrations) {
    const k = dayKey(r.createdAt);
    buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }

  const trend = Array.from({ length: TREND_DAYS }, (_, i) => {
    const date = new Date(Date.now() - (TREND_DAYS - 1 - i) * DAY_MS);
    const key = dayKey(date);
    return { date: key.slice(5), count: buckets.get(key) ?? 0 };
  });

  // 来源聚合
  const sourceMap = new Map<string, number>();
  for (const v of views) {
    const name = v.referrer || "直接访问";
    sourceMap.set(name, (sourceMap.get(name) ?? 0) + 1);
  }
  const sources = [...sourceMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, value]) => ({ name, value }));

  const cards = [
    { label: "报名人数", value: String(total), hint: `名额 ${event.capacity}` },
    { label: "报名进度", value: `${fillRate}%`, hint: `${total}/${event.capacity}` },
    { label: "已签到", value: String(checkedIn), hint: `签到率 ${checkinRate}%` },
    { label: "访问量", value: String(views.length), hint: "浏览器上报" },
  ];

  return (
    <>
      <div className="mb-6">
        <Link
          href={`/dashboard/events/${event.id}`}
          className="text-sm text-slate-500 hover:text-slate-300"
        >
          ← 返回报名者列表
        </Link>
        <h1 className="mt-3 text-xl font-semibold">统计 · {event.title}</h1>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-slate-800 bg-slate-900/40 p-4"
          >
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-100">{c.value}</p>
            <p className="mt-0.5 text-xs text-slate-600">{c.hint}</p>
          </div>
        ))}
      </div>

      <section className="mb-6 rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="mb-4 text-sm font-medium text-slate-300">
          近 {TREND_DAYS} 天报名趋势
        </h2>
        <TrendChart data={trend} />
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <h2 className="mb-4 text-sm font-medium text-slate-300">访问来源</h2>
        <SourceChart data={sources} />
      </section>

      <p className="mt-6 text-xs text-slate-600">
        访问量由浏览器在页面打开后上报，SSR 与爬虫不计入。
        统计从功能上线后开始累积，历史访问无法回溯。
      </p>
    </>
  );
}
