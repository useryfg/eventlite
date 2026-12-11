"use client";

import { useState } from "react";

interface CheckinResult {
  name: string;
  email: string;
  alreadyCheckedIn: boolean;
  checkedInAt: string;
}

export function CheckinForm({ slug }: { slug: string }) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckinResult | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !code.trim()) return;

    setPending(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/events/${slug}/checkin`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        name?: string;
        email?: string;
        alreadyCheckedIn?: boolean;
        checkedInAt?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.message ?? "签到失败");
        return;
      }

      setResult({
        name: data.name ?? "",
        email: data.email ?? "",
        alreadyCheckedIn: Boolean(data.alreadyCheckedIn),
        checkedInAt: data.checkedInAt ?? "",
      });
      setCode("");
    } catch {
      setError("网络异常，请重试");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="扫描二维码，或粘贴票码 / 票据链接"
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-600 outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "核对中…" : "签到"}
        </button>
      </form>

      {error && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {result && (
        <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/30 px-4 py-3">
          <p className="text-sm font-medium text-emerald-300">
            {result.alreadyCheckedIn ? "这张票已经签到过了" : "签到成功"}
          </p>
          <p className="mt-1 text-sm text-emerald-200/80">
            {result.name} · {result.email}
          </p>
          {result.checkedInAt && (
            <p className="mt-0.5 text-xs text-emerald-200/50">
              签到时间{" "}
              {new Date(result.checkedInAt).toLocaleString("zh-CN", {
                timeZone: "Asia/Shanghai",
              })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
