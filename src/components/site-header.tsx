import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Brand } from "./brand";

/** 公共页顶部导航。已登录时显示「进入后台」，否则显示「管理登录」。 */
export async function SiteHeader() {
  const user = await getCurrentUser().catch(() => null);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/5 bg-[#f5f6f2]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />
        <nav className="flex items-center gap-1 text-sm sm:gap-2" aria-label="主导航">
          <Link
            href="/"
            className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 sm:px-3"
          >
            活动广场
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="ml-1 inline-flex items-center whitespace-nowrap rounded-full bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-700 sm:px-4 sm:text-sm"
            >
              进入后台
            </Link>
          ) : (
            <Link
              href="/login"
              className="ml-1 inline-flex items-center whitespace-nowrap rounded-full bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-700 sm:px-4 sm:text-sm"
            >
              管理登录
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
