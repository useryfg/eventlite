import Link from "next/link";
import { CreateEventForm } from "@/components/create-event-form";

export const dynamic = "force-dynamic";

export default function NewEventPage() {
  return (
    <>
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="text-sm text-slate-500 hover:text-slate-300"
        >
          ← 返回我的活动
        </Link>
        <h1 className="mt-3 text-xl font-semibold">新建活动</h1>
      </div>

      <div className="max-w-2xl rounded-xl border border-slate-800 bg-slate-900/40 p-6">
        <CreateEventForm />
      </div>
    </>
  );
}
