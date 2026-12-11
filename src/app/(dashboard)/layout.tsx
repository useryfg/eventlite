import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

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
    <div className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <Link href="/dashboard" className="text-sm font-semibold text-slate-200">
            EventLite 后台
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">
            {user.name} · {user.email}
          </p>
        </div>
        <nav className="flex items-center gap-5">
          <Link href="/" className="text-sm text-slate-400 transition hover:text-slate-200">
            公开页
          </Link>
          <LogoutButton />
        </nav>
      </header>

      {children}
    </div>
  );
}
