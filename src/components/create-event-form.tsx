"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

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
    if (pending) return;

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
        setError(data.message ?? "创建失败");
        setPending(false);
        return;
      }

      router.push(`/dashboard/events/${data.id}`);
      router.refresh();
    } catch {
      setError("网络异常，请重试");
      setPending(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 outline-none focus:border-emerald-500";
  const labelClass = "mb-1 block text-sm text-slate-400";

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className={labelClass}>
          活动名称 <span className="text-emerald-500">*</span>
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
          rows={4}
          maxLength={2000}
          placeholder="讲什么、适合谁听、需要准备什么"
          className={inputClass}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="startsAt" className={labelClass}>
            开始时间 <span className="text-emerald-500">*</span>
          </label>
          <input
            id="startsAt"
            type="datetime-local"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-slate-600">活动开始后自动停止报名</p>
        </div>

        <div>
          <label htmlFor="capacity" className={labelClass}>
            名额上限 <span className="text-emerald-500">*</span>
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
          <p className="mt-1 text-xs text-slate-600">并发报名时不会超员</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="location" className={labelClass}>
            地点
          </label>
          <input
            id="location"
            name="location"
            maxLength={200}
            placeholder="会议室 A / 线上链接"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            发布状态
          </label>
          <select id="status" name="status" defaultValue="PUBLISHED" className={inputClass}>
            <option value="PUBLISHED">立即发布（公开可见）</option>
            <option value="DRAFT">存为草稿（仅自己可见）</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="slug" className={labelClass}>
          链接标识
        </label>
        <input
          id="slug"
          name="slug"
          placeholder="留空自动生成，例如 ai-sharing"
          className={`${inputClass} font-mono`}
        />
        <p className="mt-1 text-xs text-slate-600">
          公开链接会变成 <span className="font-mono">/e/你的标识</span>，只能用小写字母、数字、连字符
        </p>
      </div>

      {error && (
        <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !startsAt}
        className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "创建中…" : "创建活动"}
      </button>
    </form>
  );
}
