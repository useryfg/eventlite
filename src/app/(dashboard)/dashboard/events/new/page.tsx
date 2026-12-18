import Link from "next/link";
import { CreateEventForm } from "@/components/create-event-form";
import { ArrowLeftIcon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata = { title: "新建活动" };

export default function NewEventPage() {
  return (
    <>
      <div className="mb-7">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          返回我的活动
        </Link>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
          New Event
        </p>
        <h1 className="mt-1.5 font-serif text-3xl font-bold text-slate-900">新建活动</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          填写活动信息，发布后即可获得一条公开报名链接。
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
        <div className="rounded-3xl border border-slate-900/[0.06] bg-white p-6 shadow-card sm:p-8">
          <CreateEventForm />
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-900/[0.06] bg-white p-5 shadow-card">
            <h2 className="text-sm font-semibold text-slate-900">填写小贴士</h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-500">
              <li>· 活动名称尽量具体，例如「周五读书会 · 第三期」</li>
              <li>· 开始时间到达后会自动停止报名</li>
              <li>· 名额上限即并发报名也不会超员</li>
              <li>· 链接标识留空会自动生成</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-5 text-xs leading-relaxed text-brand-900/75">
            <p className="text-sm font-semibold text-brand-800">发布之后</p>
            <p className="mt-1.5">
              在「管理报名」里可以查看报名者、导出 CSV、现场签到，以及查看报名趋势与来源统计。
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
