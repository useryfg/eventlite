"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircleIcon, SpinnerIcon } from "./icons";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CreateEventForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState("");

  // 默认明天同一时刻；放在 effect 里避免服务端渲染与客户端 hydration 不一致
  useEffect(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    setStartsAt(toLocalInput(d));
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !startsAt) return;

    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: String(form.get("title") ?? ""),
          description: String(form.get("description") ?? ""),
          location: String(form.get("location") ?? ""),
          // datetime-local 是本地时间，转成带时区的 ISO 再发给服务端
          startsAt: new Date(startsAt).toISOString(),
          capacity: Number(form.get("capacity") ?? 0),
          status: String(form.get("status") ?? "PUBLISHED"),
          slug: String(form.get("slug") ?? "").trim(),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        id?: string;
      };

      if (!res.ok || !data.id) {
        setError(data.message ?? "创建失败，请检查填写内容");
        setPending(false);
        return;
      }

      router.push(`/dashboard/events/${data.id}`);
      router.refresh();
    } catch {
      setError("网络异常，请检查网络后重试");
      setPending(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10";
  const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";
  const sectionTitle = "text-xs font-semibold uppercase tracking-[0.18em] text-brand-600";

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      {/* ── 基本信息 ── */}
      <section>
        <p className={sectionTitle}>01 · 基本信息</p>
        <div className="mt-4 space-y-5">
          <div>
            <label htmlFor="title" className={labelClass}>
              活动名称 <span className="text-rose-500">*</span>
            </label>
            <input
              id="title"
              name="title"
              required
              maxLength={100}
              placeholder="例如：AI 实践分享会"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>
              活动介绍
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              maxLength={2000}
              placeholder="活动讲什么、适合谁参加、需要提前准备什么…"
              className={`${inputClass} resize-y leading-relaxed`}
            />
          </div>
        </div>
      </section>

      <div className="h-px bg-slate-100" />

      {/* ── 时间与名额 ── */}
      <section>
        <p className={sectionTitle}>02 · 时间与名额</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="startsAt" className={labelClass}>
              开始时间 <span className="text-rose-500">*</span>
            </label>
            <input
              id="startsAt"
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-slate-400">到达开始时间后自动停止报名</p>
          </div>

          <div>
            <label htmlFor="capacity" className={labelClass}>
              名额上限 <span className="text-rose-500">*</span>
            </label>
            <input
              id="capacity"
              name="capacity"
              type="number"
              min={1}
              max={10000}
              required
              defaultValue={30}
              className={inputClass}
            />
            <p className="mt-1.5 text-xs text-slate-400">满额后自动截止，并发报名也不会超员</p>
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="location" className={labelClass}>
            活动地点
          </label>
          <input
            id="location"
            name="location"
            maxLength={200}
            placeholder="例如：职工之家 · 会议室 A / 线上"
            className={inputClass}
          />
        </div>
      </section>

      <div className="h-px bg-slate-100" />

      {/* ── 发布设置 ── */}
      <section>
        <p className={sectionTitle}>03 · 发布设置</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="status" className={labelClass}>
              发布状态
            </label>
            <select id="status" name="status" defaultValue="PUBLISHED" className={inputClass}>
              <option value="PUBLISHED">立即发布（公开可见）</option>
              <option value="DRAFT">存为草稿（仅自己可见）</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-400">草稿不会出现在公开活动广场</p>
          </div>

          <div>
            <label htmlFor="slug" className={labelClass}>
              链接标识
            </label>
            <input
              id="slug"
              name="slug"
              placeholder="留空自动生成，如 ai-sharing"
              className={`${inputClass} font-mono`}
            />
            <p className="mt-1.5 text-xs text-slate-400">
              公开链接会变成 <span className="font-mono">/e/你的标识</span>（小写字母、数字、连字符）
            </p>
          </div>
        </div>
      </section>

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
        disabled={pending || !startsAt}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-brand-700/20 transition hover:bg-brand-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? (
          <>
            <SpinnerIcon className="h-4 w-4 animate-spin" />
            创建中…
          </>
        ) : (
          "创建活动"
        )}
      </button>
    </form>
  );
}
