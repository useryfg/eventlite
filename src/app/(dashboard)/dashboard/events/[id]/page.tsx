import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: "已确认",
  CANCELLED: "已取消",
  WAITLIST: "候补",
};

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
  const q = (sp.q ?? "").trim();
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
    },
  });

  if (!event) notFound();

  // 归属校验 —— 对应验收剧本 ⑦
  if (event.ownerId !== user.id) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-10 text-center">
        <p className="text-lg font-semibold text-red-300">403 · 无权访问</p>
        <p className="mt-2 text-sm text-red-400/80">
          这个活动不属于你，无法查看或导出报名数据。
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-block text-sm text-slate-400 hover:text-slate-200"
        >
          ← 返回我的活动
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

  const [rows, filteredTotal, allTotal] = await Promise.all([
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
        createdAt: true,
        checkedInAt: true,
        status: true,
      },
    }),
    prisma.registration.count({ where }),
    prisma.registration.count({ where: { eventId: event.id } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));
  const base = `/dashboard/events/${event.id}`;
  const qs = (p: number) =>
    `${base}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <>
      <div className="mb-6">
        <Link href="/dashboard" className="text-sm text-slate-500 hover:text-slate-300">
          ← 返回我的活动
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">{event.title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              已报名 <span className="text-slate-200">{allTotal}</span> / {event.capacity}
              {allTotal >= event.capacity && (
                <span className="ml-2 text-amber-400">已满</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              href={`/dashboard/events/${event.id}/checkin`}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 transition hover:border-emerald-700 hover:text-emerald-300"
            >
              签到
            </Link>
            <Link
              href={`/dashboard/events/${event.id}/stats`}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              统计
            </Link>
            <Link
              href={`/e/${event.slug}`}
              className="text-slate-400 transition hover:text-slate-200"
            >
              公开页
            </Link>
            <a
              href={`/api/events/${event.slug}/export`}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              导出 CSV
            </a>
          </div>
        </div>
      </div>

      <form method="get" className="mb-4 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="按姓名或邮箱搜索"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-600 hover:text-white"
        >
          搜索
        </button>
        {q && (
          <Link
            href={base}
            className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:text-slate-300"
          >
            清除
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-500">
          {q ? `没有匹配「${q}」的报名记录` : "还没有人报名"}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/60 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">姓名</th>
                <th className="px-4 py-3 font-medium">邮箱</th>
                <th className="px-4 py-3 font-medium">手机</th>
                <th className="px-4 py-3 font-medium">报名时间</th>
                <th className="px-4 py-3 font-medium">签到</th>
                <th className="px-4 py-3 font-medium">状态</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-slate-200">{r.name}</td>
                  <td className="px-4 py-3 text-slate-400">{r.email}</td>
                  <td className="px-4 py-3 text-slate-500">{r.phone || "—"}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {dateFmt.format(r.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {r.checkedInAt ? (
                      <span className="text-emerald-400">已签到</span>
                    ) : (
                      <span className="text-slate-600">未签到</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {STATUS_LABEL[r.status] ?? r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>
            共 {filteredTotal} 条 · 第 {page} / {totalPages} 页
          </span>
          <div className="flex gap-3">
            {page > 1 && (
              <Link href={qs(page - 1)} className="hover:text-slate-300">
                ← 上一页
              </Link>
            )}
            {page < totalPages && (
              <Link href={qs(page + 1)} className="hover:text-slate-300">
                下一页 →
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
