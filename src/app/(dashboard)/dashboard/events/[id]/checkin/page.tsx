import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CheckinForm } from "@/components/checkin-form";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  ScanIcon,
  UsersIcon,
} from "@/components/icons";
import { avatarTone, formatDateTime, nameInitial } from "@/lib/presentation";

export const dynamic = "force-dynamic";
export const metadata = { title: "现场签到" };

export default async function CheckinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true, ownerId: true, capacity: true },
  });

  if (!event) notFound();

  if (event.ownerId !== user.id) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-900/[0.06] bg-white p-10 text-center shadow-card">
        <p className="font-serif text-6xl font-bold text-rose-500">403</p>
        <h1 className="mt-4 text-xl font-semibold text-slate-900">无权访问此活动</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          你不能为别人的活动进行签到操作。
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

  const [recent, total, checkedIn] = await Promise.all([
    prisma.registration.findMany({
      where: { eventId: event.id, checkedInAt: { not: null } },
      orderBy: { checkedInAt: "desc" },
      take: 10,
      select: { id: true, name: true, email: true, checkedInAt: true },
    }),
    prisma.registration.count({ where: { eventId: event.id } }),
    prisma.registration.count({
      where: { eventId: event.id, checkedInAt: { not: null } },
    }),
  ]);

  const notChecked = Math.max(0, total - checkedIn);
  const rate = total === 0 ? 0 : Math.round((checkedIn / total) * 100);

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

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
            Check-in
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-bold text-slate-900">
            签到 · {event.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            已签到 <span className="font-semibold text-slate-800">{checkedIn}</span> /{" "}
            {total}
            {total > 0 && (
              <span className="ml-2 text-slate-400">（签到率 {rate}%）</span>
            )}
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        {/* 签到处 */}
        <section className="rounded-3xl border border-slate-900/[0.06] bg-white p-6 shadow-card sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <ScanIcon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">核验入场</h2>
              <p className="text-xs text-slate-400">
                扫描报名者出示的二维码，或粘贴票码 / 票据链接后回车
              </p>
            </div>
          </div>

          <CheckinForm slug={event.slug} />

          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            同一张票重复签到不会覆盖首次签到时间；不属于本活动的票码会被拒绝。
          </p>
        </section>

        {/* 签到概况 */}
        <aside className="rounded-3xl border border-slate-900/[0.06] bg-white p-5 shadow-card">
          <h2 className="text-sm font-semibold text-slate-900">签到概况</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <CheckCircleIcon className="h-4 w-4 text-brand-500" />
                已签到
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">{checkedIn}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <ClockIcon className="h-4 w-4 text-amber-500" />
                未签到
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">{notChecked}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-1.5 text-slate-500">
                <UsersIcon className="h-4 w-4 text-slate-400" />
                报名总人数
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">{total}</dd>
            </div>
          </dl>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all"
              style={{ width: `${rate}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">签到率 {rate}%</p>
        </aside>
      </div>

      {/* 最近签到 */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-slate-900/[0.06] bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-sm font-semibold text-slate-900">最近签到</h2>
          {recent.length > 0 && (
            <span className="text-xs text-slate-400">最新 {recent.length} 条</span>
          )}
        </div>

        {recent.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ClockIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm text-slate-500">还没有人签到</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarTone(r.email)}`}
                  >
                    {nameInitial(r.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{r.name}</p>
                    <p className="truncate text-xs text-slate-400">{r.email}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs tabular-nums text-slate-500">
                  {r.checkedInAt ? formatDateTime(r.checkedInAt) : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
