import Link from "next/link";
import { EventCover } from "./event-cover";
import { ArrowRightIcon, CalendarIcon, MapPinIcon } from "./icons";
import {
  dateParts,
  PHASE_META,
  progressPercent,
  relativeDay,
  type EventPhase,
} from "@/lib/presentation";

export interface EventCardProps {
  slug: string;
  title: string;
  description: string;
  location: string;
  startsAt: Date;
  capacity: number;
  registered: number;
  phase: EventPhase;
}

export function EventCard({
  slug,
  title,
  description,
  location,
  startsAt,
  capacity,
  registered,
  phase,
}: EventCardProps) {
  const d = dateParts(startsAt);
  const rel = phase === "open" || phase === "full" ? relativeDay(startsAt) : null;
  const meta = PHASE_META[phase];
  const pct = progressPercent(registered, capacity);
  const left = Math.max(0, capacity - registered);
  const full = phase === "full";
  const ended = phase === "ended";

  return (
    <Link
      href={`/e/${slug}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-slate-900/[0.06] bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25"
    >
      <div className="relative">
        <EventCover title={title} slug={slug} className="h-40 w-full" />

        <span
          className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium shadow-sm ring-1 ring-slate-900/5 ${meta.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          {meta.label}
        </span>

        {rel && (
          <span className="absolute right-4 top-4 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
            {rel}
          </span>
        )}

        <div className="absolute -bottom-5 right-5 flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-white shadow-md ring-1 ring-slate-900/5">
          <span className="text-[10px] font-semibold tracking-wider text-brand-600">
            {d.month}月
          </span>
          <span className="text-xl font-bold leading-none text-slate-900 tabular-nums">
            {d.day}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 pt-6">
        <div className="flex items-center gap-1.5 pr-16 text-xs text-slate-500">
          <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
          <span>
            {d.weekday} · {d.time}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-slate-900 transition group-hover:text-brand-700">
          {title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {description || "主办方暂未填写活动介绍"}
        </p>

        <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{location || "地点待定"}</span>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              已报名{" "}
              <span className="font-semibold text-slate-800 tabular-nums">{registered}</span> /{" "}
              {capacity}
            </span>
            <span
              className={`font-medium ${
                full ? "text-amber-600" : ended ? "text-slate-400" : "text-brand-700"
              }`}
            >
              {ended ? "已结束" : full ? "名额已满" : `剩余 ${left} 位`}
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                full
                  ? "bg-amber-400"
                  : ended
                    ? "bg-slate-300"
                    : "bg-gradient-to-r from-brand-500 to-brand-400"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              {phase === "open" ? "立即报名" : "查看详情"}
            </span>
            <span
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
                phase === "open"
                  ? "bg-brand-600 text-white group-hover:bg-brand-700"
                  : "bg-slate-100 text-slate-500 group-hover:bg-slate-200"
              }`}
            >
              <ArrowRightIcon className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
