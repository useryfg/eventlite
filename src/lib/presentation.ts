const TZ = "Asia/Shanghai";

export type EventPhase = "open" | "full" | "ended" | "draft" | "cancelled";

/** 由状态、开始时间、已报名人数推导出展示阶段（公共页/卡片用） */
export function getEventPhase(
  e: { status: string; startsAt: Date; capacity: number },
  registered = 0,
): EventPhase {
  if (e.status === "DRAFT") return "draft";
  if (e.status === "CANCELLED") return "cancelled";
  if (e.startsAt.getTime() <= Date.now()) return "ended";
  if (registered >= e.capacity) return "full";
  return "open";
}

export const PHASE_META: Record<
  EventPhase,
  { label: string; text: string; dot: string; soft: string }
> = {
  open: {
    label: "报名中",
    text: "text-brand-700",
    dot: "bg-brand-500",
    soft: "bg-brand-50 text-brand-700",
  },
  full: {
    label: "名额已满",
    text: "text-amber-700",
    dot: "bg-amber-500",
    soft: "bg-amber-50 text-amber-700",
  },
  ended: {
    label: "已结束",
    text: "text-slate-500",
    dot: "bg-slate-400",
    soft: "bg-slate-100 text-slate-500",
  },
  draft: {
    label: "草稿",
    text: "text-slate-500",
    dot: "bg-slate-400",
    soft: "bg-slate-100 text-slate-500",
  },
  cancelled: {
    label: "已取消",
    text: "text-rose-600",
    dot: "bg-rose-500",
    soft: "bg-rose-50 text-rose-600",
  },
};

/** 后台列表里按原始状态展示 */
export const EVENT_STATUS_META: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  DRAFT: { label: "草稿", className: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
  PUBLISHED: { label: "已发布", className: "bg-brand-50 text-brand-700", dot: "bg-brand-500" },
  CANCELLED: { label: "已取消", className: "bg-rose-50 text-rose-600", dot: "bg-rose-500" },
};

export function progressPercent(registered: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.round((registered / capacity) * 100));
}

function fmt(d: Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: TZ,
    hourCycle: "h23",
    ...opts,
  }).format(d);
}

/** 12月20日 周日 16:30 */
export function formatDateTime(d: Date): string {
  return fmt(d, {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 2026年12月20日 周日 16:30 */
export function formatFullDateTime(d: Date): string {
  return fmt(d, {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** 拆成 { year: "2026", month: "12", day: "20", weekday: "周日", time: "16:30" } */
export function dateParts(d: Date): {
  year: string;
  month: string;
  day: string;
  weekday: string;
  time: string;
} {
  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    weekday: get("weekday"),
    time: `${get("hour")}:${get("minute")}`,
  };
}

function dayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** 今天 / 明天 / 后天 / 昨天；其余返回 null */
export function relativeDay(d: Date): string | null {
  const diff = Math.round(
    (new Date(`${dayKey(d)}T00:00:00Z`).getTime() -
      new Date(`${dayKey(new Date())}T00:00:00Z`).getTime()) /
      86_400_000,
  );
  if (diff === 0) return "今天";
  if (diff === 1) return "明天";
  if (diff === 2) return "后天";
  if (diff === -1) return "昨天";
  return null;
}

const AVATAR_TONES = [
  "bg-brand-100 text-brand-700",
  "bg-sky-100 text-sky-700",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
];

function hashString(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function avatarTone(seed: string): string {
  return AVATAR_TONES[hashString(seed) % AVATAR_TONES.length];
}

export function nameInitial(name: string): string {
  return (name.trim().charAt(0) || "?").toUpperCase();
}
