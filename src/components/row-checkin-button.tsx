"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** 报名者列表里的一键签到按钮。签到成功后刷新服务端数据，该行会变成「已签到」。 */
export function RowCheckinButton({ slug, code }: { slug: string; code: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const res = await fetch(`/api/events/${slug}/checkin`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.message ?? "签到失败，请重试");
        setPending(false);
        return;
      }

      // 保持 pending，直到服务端刷新把这一行换成「已签到」
      router.refresh();
    } catch {
      setError("网络异常，请重试");
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handle}
        disabled={pending}
        className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition hover:border-brand-300 hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "签到中…" : "签到"}
      </button>
      {error && (
        <span role="alert" className="max-w-[11rem] text-right text-[11px] leading-tight text-rose-600">
          {error}
        </span>
      )}
    </span>
  );
}
