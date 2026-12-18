import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { DashboardNav } from "@/components/dashboard-nav";
import { Brand } from "@/components/brand";
import { HomeIcon } from "@/components/icons";
import { avatarTone, nameInitial } from "@/lib/presentation";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  // 未登录一律回登录页 —— 对应验收剧本 ⑥
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-[#f5f6f2] lg:flex">
      {/* ── 桌面端侧栏 ── */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-900/[0.06] bg-white lg:flex">
        <div className="px-5 pb-4 pt-6">
          <Brand href="/dashboard" />
        </div>

        <p className="px-6 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
          工作台
        </p>
        <DashboardNav />

        <div className="mt-6 border-t border-slate-100 px-3 pt-5">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <HomeIcon className="h-[18px] w-[18px] text-slate-400" />
            活动广场
          </Link>
        </div>

        <div className="mt-auto space-y-3 p-4">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-900/[0.05] bg-slate-50/80 p-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${avatarTone(user.email)}`}
            >
              {nameInitial(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{user.email}</p>
            </div>
          </div>
          <LogoutButton className="w-full" />
        </div>
      </aside>

      {/* ── 移动端顶栏 ── */}
      <header className="sticky top-0 z-30 border-b border-slate-900/[0.06] bg-white/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Brand href="/dashboard" />
          <LogoutButton />
        </div>
        <div className="border-t border-slate-100 px-3 py-1.5">
          <DashboardNav variant="horizontal" />
        </div>
      </header>

      {/* ── 内容区 ── */}
      <div className="min-w-0 flex-1 lg:pl-64">
        <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
