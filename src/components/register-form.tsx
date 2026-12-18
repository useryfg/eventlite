"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircleIcon, ArrowRightIcon, SpinnerIcon } from "./icons";

export function RegisterForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);

    try {
      const res = await fetch(`/api/events/${slug}/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          phone: String(form.get("phone") ?? ""),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        ticketCode?: string;
      };

      if (!res.ok || !data.ticketCode) {
        setError(data.message ?? "报名失败，请检查填写内容");
        setPending(false);
        return;
      }

      router.push(`/e/${slug}/ticket/${data.ticketCode}`);
    } catch {
      setError("网络异常，请检查网络后重试");
      setPending(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";
  const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className={labelClass}>
          姓名 <span className="text-rose-500">*</span>
        </label>
        <input
          id="name"
          name="name"
          required
          maxLength={50}
          autoComplete="name"
          placeholder="请输入真实姓名"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          邮箱 <span className="text-rose-500">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder="you@example.com"
          className={inputClass}
        />
        <p className="mt-1.5 text-xs text-slate-400">用于接收活动通知，同一邮箱不可重复报名</p>
      </div>

      <div>
        <label htmlFor="phone" className={labelClass}>
          手机号
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          maxLength={30}
          autoComplete="tel"
          placeholder="选填，便于活动临时通知"
          className={inputClass}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="group flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-brand-700/20 transition hover:bg-brand-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <>
            <SpinnerIcon className="h-4 w-4 animate-spin" />
            提交中…
          </>
        ) : (
          <>
            确认报名
            <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </>
        )}
      </button>
    </form>
  );
}
