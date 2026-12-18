import Link from "next/link";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-slate-900/5 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            天津能源集团文娱部门 · 职工文体活动线上服务平台。发现活动、一键报名、扫码签到。
          </p>
        </div>
        <div className="flex gap-14 text-sm">
          <div>
            <p className="font-medium text-slate-800">参与者</p>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li>
                <Link href="/" className="transition hover:text-slate-900">
                  浏览活动
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-slate-900">
                  管理登录
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-medium text-slate-800">组织者</p>
            <ul className="mt-3 space-y-2 text-slate-500">
              <li>
                <Link href="/dashboard" className="transition hover:text-slate-900">
                  活动后台
                </Link>
              </li>
              <li>
                <Link href="/dashboard/events/new" className="transition hover:text-slate-900">
                  发布活动
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-900/5">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} 天津能源集团 · 文娱部门</span>
          <span>让每一次相聚，都值得期待</span>
        </div>
      </div>
    </footer>
  );
}
