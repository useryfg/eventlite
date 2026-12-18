import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { EventCover } from "@/components/event-cover";
import { RowCheckinButton } from "@/components/row-checkin-button";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChartIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  MapPinIcon,
  QrCodeIcon,
  SearchIcon,
  UsersIcon,
} from "@/components/icons";
import {
  avatarTone,
  dateParts,
  EVENT_STATUS_META,
  formatDateTime,
  nameInitial,
  progressPercent,
} from "@/lib/presentation";

export const dynamic = "force-dynamic";
export const metadata = { title: "管理报名" };

const PAGE_SIZE = 20;

export default async function EventManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const event = await prisma.event.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      capacity: true,
      status: true,
      ownerId: true,
      startsAt: true,
      location: true,
    },
  });

  if (!event) notFound();

  // 归属校验 —— 对应验收剧本 ⑦
  if (event.ownerId !== user.id) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-900/[0.06] bg-white p-10 text-center shadow-card">
        <p className="font-serif text-6xl font-bold text-rose-500">403</p>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">无权访问此活动</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          这个活动不属于当前账号，无法查看或导出报名数据。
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

  const where = {
    eventId: event.id,
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [rows, filteredTotal, allTotal, checkedInTotal] = await Promise.all([
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        ticketCode: true,
        createdAt: true,
        checkedInAt: true,
        status: true,
      },
    }),
    prisma.registration.count({ where }),
    prisma.registration.count({ where: { eventId: event.id } }),
    prisma.registration.count({
      where: { eventId: event.id, checkedInAt: { not: null } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));
  const base = `/dashboard/events/${event.id}`;
  const qs = (p: number) =>
    `${base}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  const statusMeta = EVENT_STATUS_META[event.status] ?? EVENT_STATUS_META.DRAFT;
  const started = event.startsAt.getTime() <= Date.now();
  const left = Math.max(0, event.capacity - allTotal);
  const pct = progressPercent(allTotal, event.capacity);
  const checkinRate = allTotal === 0 ? 0 : Math.round((checkedInTotal / allTotal) * 100);
  const d = dateParts(event.startsAt);

  const kpis = [
    {
      label: "已报名",
      value: String(allTotal),
      hint: `名额 ${event.capacity} 人 · 报名进度 ${pct}%`,
      tone: "bg-brand-50 text-brand-700",
      icon: <UsersIcon className="h-[18px] w-[18px]" />,
    },
    {
      label: "剩余名额",
      value: String(left),
      hint: left === 0 ? "名额已满" : started ? "报名已截止" : "可继续报名",
      tone: "bg-sky-50 text-sky-700",
      icon: <CalendarIcon className="h-[18px] w-[18px]" />,
    },
    {
      label: "已签到",
      value: String(checkedInTotal),
      hint: allTotal === 0 ? "暂无签到" : `签到率 ${checkinRate}%`,
      tone: "bg-amber-50 text-amber-700",
      icon: <CheckCircleIcon className="h-[18px] w-[18px]" />,
    },
    {
      label: "未签到",
      value: String(Math.max(0, allTotal - checkedInTotal)),
      hint: "活动现场可一键签到",
      tone: "bg-violet-50 text-violet-700",
      icon: <ClockIcon className="h-[18px] w-[18px]" />,
    },
  ];

  return (
    <>
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          返回我的活动
        </Link>
      </div>

      {/* ── 活动头卡 ── */}
      <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <EventCover
            title={event.title}
            slug={event.slug}
            variant="thumb"
            className="h-28 w-full shrink-0 rounded-2xl sm:h-24 sm:w-40"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-bold leading-snug text-slate-900">
                {event.title}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
              {event.status === "PUBLISHED" && started && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-500">
                  已结束
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-4 w-4" />
                {d.month}月{d.day}日 {d.weekday} {d.time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPinIcon className="h-4 w-4" />
                {event.location || "地点待定"}
              </span>
              <a
                href={`/e/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-brand-700 transition hover:text-brand-800"
              >
                公开页
                <ExternalLinkIcon className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
          <Link
            href={`/dashboard/events/${event.id}/checkin`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-brand-700/20 transition hover:bg-brand-800"
          >
            <QrCodeIcon className="h-4 w-4" />
            签到
          </Link>
          <Link
            href={`/dashboard/events/${event.id}/stats`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            <ChartIcon className="h-4 w-4" />
            统计
          </Link>
          <a
            href={`/api/events/${event.slug}/export`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
          >
            <DownloadIcon className="h-4 w-4" />
            导出 CSV
          </a>
        </div>
      </section>

      {/* ── 指标卡 ── */}
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${k.tone}`}
              >
                {k.icon}
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{k.value}</p>
            <p className="mt-1 text-xs text-slate-400">{k.hint}</p>
          </div>
        ))}
      </div>

      {/* ── 报名者名单 ── */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-900/[0.06] bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">报名者名单</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              共 {allTotal} 人报名{checkedInTotal > 0 ? `，已签到 ${checkedInTotal} 人` : ""}
            </p>
          </div>

          <form method="get" className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                defaultValue={q}
                placeholder="搜索姓名或邮箱"
                aria-label="搜索报名者"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10 sm:w-60"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              搜索
            </button>
            {q && (
              <Link
                href={base}
                className="rounded-xl px-3 py-2 text-sm text-slate-500 transition hover:text-slate-900"
              >
                清除
              </Link>
            )}
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <UsersIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm text-slate-500">
              {q ? `没有匹配「${q}」的报名记录` : "还没有人报名"}
            </p>
            {q ? (
              <Link
                href={base}
                className="mt-3 text-sm font-medium text-brand-700 transition hover:text-brand-800"
              >
                查看全部报名者
              </Link>
            ) : (
              event.status === "PUBLISHED" && (
                <a
                  href={`/e/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 text-sm font-medium text-brand-700 transition hover:text-brand-800"
                >
                  去公开页分享活动链接 →
                </a>
              )
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-400">
                  <th className="px-5 py-3 font-medium">报名者</th>
                  <th className="px-3 py-3 font-medium">手机号</th>
                  <th className="px-3 py-3 font-medium">报名时间</th>
                  <th className="px-3 py-3 font-medium">签到状态</th>
                  <th className="px-5 py-3 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarTone(r.email)}`}
                        >
                          {nameInitial(r.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{r.name}</p>
                          <p className="truncate text-xs text-slate-400">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 tabular-nums text-slate-500">
                      {r.phone || "—"}
                    </td>
                    <td className="px-3 py-3.5 tabular-nums text-slate-500">
                      {formatDateTime(r.createdAt)}
                    </td>
                    <td className="px-3 py-3.5">
                      {r.checkedInAt ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                          <CheckCircleIcon className="h-3.5 w-3.5" />
                          已签到
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                          <ClockIcon className="h-3.5 w-3.5" />
                          未签到
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {r.checkedInAt ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <RowCheckinButton slug={event.slug} code={r.ticketCode} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5">
            <span className="text-xs text-slate-500">
              共 {filteredTotal} 条 · 第 {page} / {totalPages} 页
            </span>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link
                  href={qs(page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  <ChevronLeftIcon className="h-3.5 w-3.5" />
                  上一页
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 px-3 py-1.5 text-xs text-slate-300">
                  <ChevronLeftIcon className="h-3.5 w-3.5" />
                  上一页
                </span>
              )}
              {page < totalPages ? (
                <Link
                  href={qs(page + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  下一页
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-100 px-3 py-1.5 text-xs text-slate-300">
                  下一页
                  <ChevronRightIcon className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
