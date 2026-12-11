import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { CheckinForm } from "@/components/checkin-form";

export const dynamic = "force-dynamic";

const timeFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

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
      <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-10 text-center">
        <p className="text-lg font-semibold text-red-300">403 · 无权访问</p>
        <p className="mt-2 text-sm text-red-400/80">你不能为别人的活动签到。</p>
        <Link href="/dashboard" className="mt-6 inline-block text-sm text-slate-400 hover:text-slate-200">
          ← 返回我的活动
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

  return (
    <>
      <div className="mb-6">
        <Link
          href={`/dashboard/events/${event.id}`}
          className="text-sm text-slate-500 hover:text-slate-300"
        >
          ← 返回报名者列表
        </Link>
        <h1 className="mt-3 text-xl font-semibold">签到 · {event.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          已签到 <span className="text-slate-200">{checkedIn}</span> / {total}
          {total > 0 && (
            <span className="ml-2 text-slate-600">
              （{Math.round((checkedIn / total) * 100)}%）
            </span>
          )}
        </p>
      </div>

      <div className="max-w-2xl rounded-xl border border-slate-800 bg-slate-900/40 p-6">
        <CheckinForm slug={event.slug} />
      </div>

      <h2 className="mt-8 mb-3 text-sm font-medium text-slate-400">最近签到</h2>

      {recent.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-600">
          还没有人签到
        </div>
      ) : (
        <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800">
          {recent.map((r) => (
            <li key={r.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <div>
                <span className="text-slate-200">{r.name}</span>
                <span className="ml-2 text-xs text-slate-500">{r.email}</span>
              </div>
              <span className="text-xs text-slate-500">
                {r.checkedInAt ? timeFmt.format(r.checkedInAt) : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
