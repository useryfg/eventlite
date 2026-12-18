"use client";

import { useState } from "react";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  QrCodeIcon,
  SpinnerIcon,
} from "./icons";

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
        setError(data.message ?? "签到失败，请核对票码");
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
      <form onSubmit={submit} className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <QrCodeIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="扫描二维码，或粘贴票码 / 票据链接"
            aria-label="票码"
            autoComplete="off"
            spellCheck={false}
            className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 py-3.5 pl-12 pr-4 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
          />
        </div>
        <button
          type="submit"
          disabled={pending || !code.trim()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-brand-700 px-7 py-3.5 text-sm font-semibold text-white shadow-sm shadow-brand-700/20 transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <>
              <SpinnerIcon className="h-4 w-4 animate-spin" />
              核对中…
            </>
          ) : (
            "签到"
          )}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <div
          className={`flex items-start gap-3 rounded-2xl border px-4 py-4 ${
            result.alreadyCheckedIn
              ? "border-amber-200 bg-amber-50"
              : "border-brand-200 bg-brand-50"
          }`}
        >
          <CheckCircleIcon
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              result.alreadyCheckedIn ? "text-amber-600" : "text-brand-600"
            }`}
          />
          <div className="min-w-0">
            <p
              className={`text-sm font-semibold ${
                result.alreadyCheckedIn ? "text-amber-800" : "text-brand-800"
              }`}
            >
              {result.alreadyCheckedIn ? "这张票已经签到过了" : "签到成功"}
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {result.name} · {result.email}
            </p>
            {result.checkedInAt && (
              <p className="mt-0.5 text-xs text-slate-500">
                签到时间{" "}
                {new Date(result.checkedInAt).toLocaleString("zh-CN", {
                  timeZone: "Asia/Shanghai",
                })}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
