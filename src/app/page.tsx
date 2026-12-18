import Link from "next/link";
import { prisma } from "@/lib/db";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventCard } from "@/components/event-card";
import { SearchIcon } from "@/components/icons";
import { XCircleIcon } from "@/components/home-icons";
import { getEventPhase } from "@/lib/presentation";

export const dynamic = "force-dynamic";

type Tab = "all" | "open" | "ended";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const tab: Tab = sp.tab === "open" || sp.tab === "ended" ? sp.tab : "all";

  const now = Date.now();

  const published = await prisma.event.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { startsAt: "asc" },
    include: { _count: { select: { registrations: true } } },
  });

  const enriched = published.map((event) => {
    const registered = event._count.registrations;
    const started = event.startsAt.getTime() <= now;
    const full = registered >= event.capacity;
    return {
      event,
      registered,
      started,
      full,
      phase: getEventPhase(event, registered),
    };
  });

  const stats = {
    open: enriched.filter((e) => !e.started).length,
    ended: enriched.filter((e) => e.started).length,
    registrations: enriched.reduce((sum, e) => sum + e.registered, 0),
  };

  const kw = q.toLowerCase();
  const searched = kw
    ? enriched.filter((e) =>
        `${e.event.title} ${e.event.location} ${e.event.description}`
          .toLowerCase()
          .includes(kw),
      )
    : enriched;

  const counts = {
    all: searched.length,
    open: searched.filter((e) => !e.started && !e.full).length,
    ended: searched.filter((e) => e.started).length,
  };

  let list = searched;
  if (tab === "open") {
    list = searched
      .filter((e) => !e.started && !e.full)
      .sort((a, b) => a.event.startsAt.getTime() - b.event.startsAt.getTime());
  } else if (tab === "ended") {
    list = searched
      .filter((e) => e.started)
      .sort((a, b) => b.event.startsAt.getTime() - a.event.startsAt.getTime());
  } else {
    const upcoming = searched
      .filter((e) => !e.started)
      .sort((a, b) => a.event.startsAt.getTime() - b.event.startsAt.getTime());
    const past = searched
      .filter((e) => e.started)
      .sort((a, b) => b.event.startsAt.getTime() - a.event.startsAt.getTime());
    list = [...upcoming, ...past];
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "all", label: "全部活动", count: counts.all },
    { key: "open", label: "可报名", count: counts.open },
    { key: "ended", label: "已结束", count: counts.ended },
  ];

  const tabHref = (key: Tab) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (key !== "all") params.set("tab", key);
    const s = params.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <>
      <SiteHeader />

      <main>
        {/* ───────── Hero ───────── */}
        <section className="relative overflow-hidden bg-brand-950 text-white">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl" />
            <div className="absolute right-[-8%] top-[-30%] h-[34rem] w-[34rem] rounded-full bg-amber-400/10 blur-3xl" />
            <div className="absolute bottom-[-40%] left-[30%] h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
            <div
              className="absolute inset-0 opacity-[0.08]"
              style={{
                backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="absolute -right-24 top-10 hidden h-80 w-80 rounded-full border border-white/10 lg:block" />
            <div className="absolute right-10 top-32 hidden h-48 w-48 rounded-full border border-white/10 lg:block" />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-brand-100">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              天津能源集团 · 文娱部门
            </p>

            <h1 className="mt-5 max-w-2xl font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-[3.4rem]">
              工作之外，
              <br className="sm:hidden" />
              <span className="text-amber-300">也有好去处。</span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-100/80">
              读书会、分享会、观影、运动与亲子时光 —— 发现身边的职工文娱活动，一键报名，轻松参与。
            </p>

            <form
              action="/"
              method="get"
              role="search"
              className="mt-8 flex max-w-xl items-center gap-1.5 rounded-2xl border border-white/15 bg-white/10 p-1.5 backdrop-blur transition focus-within:border-white/30"
            >
              <SearchIcon className="ml-2.5 h-4 w-4 shrink-0 text-white/60" />
              <input
                name="q"
                defaultValue={q}
                placeholder="搜索活动名称、地点或介绍…"
                aria-label="搜索活动"
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-white placeholder:text-white/50 outline-none"
              />
              {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-900 transition hover:bg-brand-50"
              >
                搜索
              </button>
            </form>

            <dl className="mt-10 flex max-w-lg items-stretch">
              {[
                { label: "正在报名", value: stats.open },
                { label: "累计报名", value: stats.registrations },
                { label: "已结束", value: stats.ended },
              ].map((s, i) => (
                <div
                  key={s.label}
                  className={`pr-8 ${i > 0 ? "border-l border-white/10 pl-8" : ""}`}
                >
                  <dd className="text-2xl font-bold tabular-nums text-white sm:text-3xl">
                    {s.value}
                  </dd>
                  <dt className="mt-1 text-xs text-brand-100/70">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ───────── 活动列表 ───────── */}
        <section className="mx-auto max-w-6xl px-4 pb-6 pt-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
                Events
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-bold text-slate-900 sm:text-[28px]">
                近期活动
              </h2>
              {q && (
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                  搜索「<span className="font-medium text-slate-800">{q}</span>」· 共{" "}
                  {counts[tab]} 个结果
                  <Link
                    href={tab === "all" ? "/" : `/?tab=${tab}`}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition hover:bg-slate-300"
                  >
                    <XCircleIcon className="h-3 w-3" />
                    清除搜索
                  </Link>
                </p>
              )}
            </div>

            <div
              className="flex flex-wrap items-center gap-1 rounded-full border border-slate-900/[0.06] bg-white p-1 shadow-sm"
              role="tablist"
              aria-label="活动筛选"
            >
              {tabs.map((t) => {
                const active = tab === t.key;
                return (
                  <Link
                    key={t.key}
                    href={tabHref(t.key)}
                    role="tab"
                    aria-selected={active}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition ${
                      active
                        ? "bg-brand-700 font-medium text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {t.label}
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? "text-white/70" : "text-slate-400"
                      }`}
                    >
                      {t.count}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {list.length === 0 ? (
            <div className="animate-fade-up mt-8 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <SearchIcon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                {q
                  ? `没有找到与「${q}」相关的活动`
                  : tab === "open"
                    ? "暂时没有可报名的活动"
                    : tab === "ended"
                      ? "还没有已结束的活动"
                      : "还没有发布活动"}
              </h3>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
                {q
                  ? "换个关键词试试，或清除搜索查看全部活动。"
                  : tab === "open"
                    ? "目前的活动可能已结束或名额已满，去看看全部活动吧。"
                    : "主办方发布活动后会显示在这里。"}
              </p>
              {(q || tab !== "all") && (
                <Link
                  href="/"
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                >
                  查看全部活动
                </Link>
              )}
            </div>
          ) : (
            <div className="animate-fade-up mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map(({ event, registered, phase }, index) => (
                <div
                  key={event.id}
                  style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
                  className="animate-fade-up flex [&>a]:w-full"
                >
                  <EventCard
                    slug={event.slug}
                    title={event.title}
                    description={event.description}
                    location={event.location}
                    startsAt={event.startsAt}
                    capacity={event.capacity}
                    registered={registered}
                    phase={phase}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
