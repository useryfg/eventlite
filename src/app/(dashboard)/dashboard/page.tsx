import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { EventCover } from "@/components/event-cover";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  LayoutGridIcon,
  MapPinIcon,
  PlusIcon,
  UsersIcon,
} from "@/components/icons";
import {
  dateParts,
  EVENT_STATUS_META,
  getEventPhase,
  PHASE_META,
  progressPercent,
} from "@/lib/presentation";

export const dynamic = "force-dynamic";
export const metadata = { title: "活动后台" };

function greetingForNow(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  if (hour < 6) return "夜深了";
  if (hour < 12) return "上午好";
  if (hour < 14) return "中午好";
  if (hour < 18) return "下午好";
  return "晚上好";
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // 只查自己创建的活动 —— 对应验收剧本 ⑦ 的数据层隔离
  const events = await prisma.event.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { registrations: true } } },
  });

  const now = Date.now();
  const publishedCount = events.filter((e) => e.status === "PUBLISHED").length;
  const upcomingCount = events.filter(
    (e) => e.status === "PUBLISHED" && e.startsAt.getTime() > now,
  ).length;
  const endedCount = events.filter(
    (e) => e.status === "PUBLISHED" && e.startsAt.getTime() <= now,
  ).length;
  const totalRegistrations = events.reduce((sum, e) => sum + e._count.registrations, 0);

  const stats = [
    {
      label: "活动总数",
      value: events.length,
      hint: `已发布 ${publishedCount} 个`,
      icon: <LayoutGridIcon className="h-[18px] w-[18px]" />,
      tone: "bg-brand-50 text-brand-700",
    },
    {
      label: "即将开始",
      value: upcomingCount,
      hint: "正在接受报名",
      icon: <CalendarIcon className="h-[18px] w-[18px]" />,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "累计报名",
      value: totalRegistrations,
      hint: "全部活动合计",
      icon: <UsersIcon className="h-[18px] w-[18px]" />,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "已结束活动",
      value: endedCount,
      hint: "可回看签到与统计",
      icon: <CheckCircleIcon className="h-[18px] w-[18px]" />,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
            Dashboard
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-bold text-slate-900">我的活动</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {greetingForNow()}，{user.name}。这是你的活动与报名概况。
          </p>
        </div>
        <Link
          href="/dashboard/events/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-brand-700/20 transition hover:bg-brand-800"
        >
          <PlusIcon className="h-4 w-4" />
          新建活动
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${s.tone}`}
              >
                {s.icon}
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{s.value}</p>
            <p className="mt-1 text-xs text-slate-400">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">活动列表</h2>
        <span className="text-xs text-slate-400">共 {events.length} 个</span>
      </div>

      <div className="mt-4 space-y-3">
        {events.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <CalendarIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">还没有活动</h3>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
              创建你的第一个活动，生成报名链接后即可分享给同事报名。
            </p>
            <Link
              href="/dashboard/events/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
            >
              <PlusIcon className="h-4 w-4" />
              新建活动
            </Link>
          </div>
        ) : (
          events.map((event) => {
            const registered = event._count.registrations;
            const pct = progressPercent(registered, event.capacity);
            const phase = getEventPhase(event, registered);
            const phaseMeta = PHASE_META[phase];
            // 已发布的活动按真实阶段展示（报名中 / 名额已满 / 已结束），草稿与已取消保持原状态
            const meta =
              event.status === "PUBLISHED"
                ? { label: phaseMeta.label, className: phaseMeta.soft, dot: phaseMeta.dot }
                : (EVENT_STATUS_META[event.status] ?? EVENT_STATUS_META.DRAFT);
            const d = dateParts(event.startsAt);

            return (
              <div
                key={event.id}
                className="group flex flex-col gap-4 rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card transition hover:shadow-lift sm:flex-row sm:items-center sm:gap-5 sm:p-5"
              >
                <Link
                  href={`/dashboard/events/${event.id}`}
                  className="relative block shrink-0 overflow-hidden rounded-xl"
                  aria-label={`管理 ${event.title}`}
                >
                  <EventCover
                    title={event.title}
                    slug={event.slug}
                    variant="thumb"
                    className="h-24 w-full sm:h-20 sm:w-32"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      className="truncate text-base font-semibold text-slate-900 transition group-hover:text-brand-700"
                    >
                      {event.title}
                    </Link>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.className}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {d.month}月{d.day}日 {d.weekday} {d.time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPinIcon className="h-3.5 w-3.5" />
                      {event.location || "地点待定"}
                    </span>
                  </div>

                  <div className="mt-3 flex max-w-sm items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-slate-500">
                      报名 {registered}/{event.capacity}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {event.status === "PUBLISHED" && (
                    <Link
                      href={`/e/${event.slug}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                    >
                      公开页
                    </Link>
                  )}
                  <Link
                    href={`/dashboard/events/${event.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-700"
                  >
                    管理报名
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
