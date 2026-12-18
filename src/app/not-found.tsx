import Link from "next/link";
import { ArrowLeftIcon, SearchIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f6f2] px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-900/[0.06] bg-white p-10 text-center shadow-lift">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <SearchIcon className="h-6 w-6" />
        </div>
        <p className="mt-6 font-serif text-6xl font-bold tracking-tight text-slate-900">404</p>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">页面走丢了</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          这个活动可能尚未发布、已经下线，或者链接地址有误。
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          返回活动广场
        </Link>
      </div>
    </main>
  );
}
