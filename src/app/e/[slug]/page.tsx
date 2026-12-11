import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { RegisterForm } from "@/components/register-form";
import { ViewTracker } from "@/components/view-tracker";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
});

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
  const left = event.capacity - registered;
  const started = event.startsAt.getTime() < Date.now();

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <ViewTracker slug={event.slug} />
      <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
        ← 返回列表
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight">{event.title}</h1>

      <dl className="mt-6 space-y-2 text-sm">
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 text-slate-500">时间</dt>
          <dd className="text-slate-200">{dateFmt.format(event.startsAt)}</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 text-slate-500">地点</dt>
          <dd className="text-slate-200">{event.location || "待定"}</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-16 shrink-0 text-slate-500">名额</dt>
          <dd className="text-slate-200">
            已报名 {registered} / {event.capacity}
            {left > 0 ? (
              <span className="ml-2 text-emerald-400">剩余 {left}</span>
            ) : (
              <span className="ml-2 text-amber-400">已满</span>
            )}
          </dd>
        </div>
      </dl>

      {event.description && (
        <p className="mt-8 whitespace-pre-wrap leading-relaxed text-slate-300">
          {event.description}
        </p>
      )}

      <div className="mt-10 rounded-xl border border-slate-800 bg-slate-900/40 p-6">
        {started ? (
          <p className="text-sm text-slate-400">活动已经开始，报名已关闭。</p>
        ) : left <= 0 ? (
          <p className="text-sm text-amber-400">
            名额已满。如有候补需求，请联系主办方。
          </p>
        ) : (
          <>
            <h2 className="mb-4 text-sm font-semibold text-slate-200">
              报名参加（剩余 {left} 个名额）
            </h2>
            <RegisterForm slug={event.slug} />
          </>
        )}
      </div>
    </main>
  );
}
