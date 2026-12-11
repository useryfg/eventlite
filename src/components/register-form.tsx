"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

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
        setError(data.message ?? "报名失败，请检查表单");
        setPending(false);
        return;
      }

      router.push(`/e/${slug}/ticket/${data.ticketCode}`);
    } catch {
      setError("网络异常，请重试");
      setPending(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 outline-none focus:border-emerald-500";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="mb-1 block text-sm text-slate-400">
          姓名 <span className="text-emerald-500">*</span>
        </label>
        <input
          id="name"
          name="name"
          required
          maxLength={50}
          placeholder="你的名字"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-1 block text-sm text-slate-400">
          邮箱 <span className="text-emerald-500">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={200}
          placeholder="you@example.com"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-slate-600">同一邮箱重复报名会被拒绝</p>
      </div>

      <div>
        <label htmlFor="phone" className="mb-1 block text-sm text-slate-400">
          手机号
        </label>
        <input
          id="phone"
          name="phone"
          maxLength={30}
          placeholder="选填"
          className={inputClass}
        />
      </div>

      {error && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "提交中…" : "确认报名"}
      </button>
    </form>
  );
}
