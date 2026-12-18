import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { SourceChart, TrendChart } from "@/components/stats-charts";
import {
  ArrowLeftIcon,
  ChartIcon,
  CheckCircleIcon,
  EyeIcon,
  UsersIcon,
} from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "数据统计" };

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
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-900/[0.06] bg-white p-10 text-center shadow-card">
        <p className="font-serif text-6xl font-bold text-rose-500">403</p>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">无权访问此活动</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          你不能查看别人的活动统计。
        </p>
        <Link
          href="/dashboard"
          className="mt-7 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          返回我的活动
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

  // 来源聚合（只取前 6）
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
    {
      label: "报名人数",
      value: String(total),
      hint: `名额 ${event.capacity} 人`,
      icon: <UsersIcon className="h-[18px] w-[18px]" />,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      label: "报名进度",
      value: `${fillRate}%`,
      hint: `${total}/${event.capacity} 个名额已报名`,
      icon: <ChartIcon className="h-[18px] w-[18px]" />,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "已签到",
      value: String(checkedIn),
      hint: `签到率 ${checkinRate}%`,
      icon: <CheckCircleIcon className="h-[18px] w-[18px]" />,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "访问量",
      value: String(views.length),
      hint: "浏览器上报",
      icon: <EyeIcon className="h-[18px] w-[18px]" />,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <>
      <div className="mb-6">
        <Link
          href={`/dashboard/events/${event.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          返回报名者列表
        </Link>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
          Analytics
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-bold text-slate-900">
          统计 · {event.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          报名、签到与访问数据一览。
        </p>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">{c.label}</p>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${c.tone}`}
              >
                {c.icon}
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{c.value}</p>
            <p className="mt-1 text-xs text-slate-400">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-5">
        <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-card sm:p-6 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              近 {TREND_DAYS} 天报名趋势
            </h2>
            <span className="text-xs text-slate-400">按天统计 · 北京时间</span>
          </div>
          <TrendChart data={trend} />
        </section>

        <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-card sm:p-6 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">访问来源</h2>
            <span className="text-xs text-slate-400">共 {views.length} 次</span>
          </div>
          <SourceChart data={sources} />
        </section>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-slate-400">
        访问量由浏览器在页面打开后上报，SSR 与爬虫不计入。统计从功能上线后开始累积，历史访问无法回溯。
      </p>
    </>
  );
}
