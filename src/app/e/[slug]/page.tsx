import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { RegisterForm } from "@/components/register-form";
import { ViewTracker } from "@/components/view-tracker";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventCover } from "@/components/event-cover";
import { ShareButton } from "@/components/share-button";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircleIcon,
  MapPinIcon,
  UsersIcon,
} from "@/components/icons";
import {
  dateParts,
  formatDateTime,
  getEventPhase,
  PHASE_META,
  progressPercent,
} from "@/lib/presentation";

export const dynamic = "force-dynamic";

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const event = await prisma.event.findUnique({
    where: { slug },
    include: { _count: { select: { registrations: true } } },
  });

  // 草稿和已取消的活动不对外暴露
  if (!event || event.status !== "PUBLISHED") {
    notFound();
  }

  const registered = event._count.registrations;
  const left = Math.max(0, event.capacity - registered);
  const started = event.startsAt.getTime() <= Date.now();
  const phase = getEventPhase(event, registered);
  const meta = PHASE_META[phase];
  const pct = progressPercent(registered, event.capacity);
  const d = dateParts(event.startsAt);

  return (
    <>
      <SiteHeader />
      <ViewTracker slug={event.slug} />

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">
        <nav aria-label="面包屑" className="flex items-center gap-1.5 text-sm text-slate-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            活动广场
          </Link>
          <span className="text-slate-300">/</span>
          <span className="line-clamp-1 text-slate-400">{event.title}</span>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          {/* ── 左侧：活动信息 ── */}
          <article className="min-w-0">
            <EventCover
              title={event.title}
              slug={event.slug}
              variant="hero"
              className="h-56 w-full rounded-3xl shadow-card sm:h-72"
            />

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${meta.soft}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </span>
              <ShareButton title={event.title} />
            </div>

            <h1 className="mt-4 font-serif text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {event.title}
            </h1>
            <p className="mt-3 text-sm text-slate-500">主办 · 天津能源集团 文娱部门</p>

            <dl className="mt-7 grid gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <CalendarIcon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    活动时间
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium leading-snug text-slate-800">
                    {d.year}年{d.month}月{d.day}日 {d.weekday}
                    <span className="mt-0.5 block text-xs font-normal text-slate-500">
                      {d.time} 开始
                    </span>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <MapPinIcon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    活动地点
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium leading-snug text-slate-800">
                    {event.location || "地点待定"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-slate-900/[0.06] bg-white p-4 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <UsersIcon className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    报名名额
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium leading-snug text-slate-800">
                    已报名 {registered} / {event.capacity}
                    <span
                      className={`mt-0.5 block text-xs font-normal ${
                        left > 0 ? "text-brand-600" : "text-amber-600"
                      }`}
                    >
                      {left > 0 ? `剩余 ${left} 位` : "名额已满"}
                    </span>
                  </dd>
                </div>
              </div>
            </dl>

            <section className="mt-9 rounded-3xl border border-slate-900/[0.06] bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-serif text-xl font-bold text-slate-900">活动介绍</h2>
              {event.description ? (
                <p className="mt-4 whitespace-pre-wrap text-[15px] leading-8 text-slate-600">
                  {event.description}
                </p>
              ) : (
                <p className="mt-4 text-sm text-slate-400">主办方暂未填写活动介绍。</p>
              )}
            </section>
          </article>

          {/* ── 右侧：报名卡片 ── */}
          <aside className="lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-3xl border border-slate-900/[0.06] bg-white shadow-card">
              <div className="border-b border-slate-100 px-6 py-5">
                <h2 className="font-serif text-lg font-bold text-slate-900">报名参加</h2>
                <p className="mt-1 text-xs text-slate-400">填写信息，获取专属电子票</p>
              </div>

              <div className="p-6">
                {started ? (
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <CalendarIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">报名已截止</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                      活动已于 {formatDateTime(event.startsAt)} 开始，报名已关闭。
                    </p>
                    <Link
                      href="/"
                      className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                    >
                      查看其他活动
                    </Link>
                  </div>
                ) : left <= 0 ? (
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                      <UsersIcon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">名额已满</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                      本场活动的 {event.capacity} 个名额已全部报满。如有候补需求，请联系主办方。
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-xs text-slate-500">剩余名额</p>
                        <p className="mt-1 text-3xl font-bold tabular-nums text-brand-700">
                          {left}
                          <span className="ml-1 text-sm font-normal text-slate-400">
                            / {event.capacity} 人
                          </span>
                        </p>
                      </div>
                      <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-500" />
                        </span>
                        正在报名
                      </span>
                    </div>

                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">
                      已有 {registered} 人报名
                    </p>

                    <div className="my-5 h-px bg-slate-100" />

                    <RegisterForm slug={event.slug} />
                  </>
                )}
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 px-1 text-xs leading-relaxed text-slate-500">
              <li className="flex gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                报名成功后凭票码或二维码入场
              </li>
              <li className="flex gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                同一邮箱仅可报名一次，活动开始后自动截止
              </li>
              <li className="flex gap-2">
                <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                请如实填写信息，便于主办方通知活动变动
              </li>
            </ul>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
