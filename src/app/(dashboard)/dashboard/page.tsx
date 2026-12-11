import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "草稿",
  PUBLISHED: "已发布",
  CANCELLED: "已取消",
};

const STATUS_STYLE: Record<string, string> = {
  DRAFT: "text-slate-400 border-slate-700",
  PUBLISHED: "text-emerald-400 border-emerald-900",
  CANCELLED: "text-red-400 border-red-900",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // 只查自己创建的活动 —— 对应验收剧本 ⑦ 的数据层隔离
  const events = await prisma.event.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { registrations: true } } },
  });

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">我的活动</h1>
        <span className="text-xs text-slate-500">共 {events.length} 个</span>
      </div>

      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 p-12 text-center text-sm text-slate-500">
          还没有活动
        </div>
      ) : (
        <ul className="space-y-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-medium text-slate-100">
                    {event.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] ${STATUS_STYLE[event.status] ?? ""}`}
                  >
                    {STATUS_LABEL[event.status] ?? event.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {dateFmt.format(event.startsAt)} · 报名{" "}
                  {event._count.registrations}/{event.capacity}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-4 text-xs">
                <Link
                  href={`/e/${event.slug}`}
                  className="text-slate-500 transition hover:text-slate-300"
                >
                  公开页
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
