const COVERS = [
  { from: "#072e27", to: "#1a8068", accent: "#f6c453" },
  { from: "#0f2d47", to: "#2b78a8", accent: "#8ed1f5" },
  { from: "#3b2358", to: "#7c55c4", accent: "#f6c9e4" },
  { from: "#7a3418", to: "#d97a3f", accent: "#fde08a" },
  { from: "#6e1c37", to: "#c14d74", accent: "#f9c5d8" },
  { from: "#1d2c38", to: "#4b6a80", accent: "#7ee0c0" },
];

function pick(slug: string) {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) {
    h = (h * 33 + slug.charCodeAt(i)) >>> 0;
  }
  return COVERS[h % COVERS.length];
}

/**
 * 活动封面：不依赖外部图片，按 slug 确定性地选一组渐变色 + 标题首字。
 * 同一活动在列表、详情、后台里封面始终一致。
 */
export function EventCover({
  title,
  slug,
  variant = "card",
  className = "",
}: {
  title: string;
  slug: string;
  variant?: "card" | "hero" | "thumb";
  className?: string;
}) {
  const c = pick(slug || title);
  const glyph = title.trim().charAt(0) || "活";

  if (variant === "thumb") {
    return (
      <div
        aria-hidden
        className={`relative overflow-hidden ${className}`}
        style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
      >
        <span className="absolute inset-0 flex items-center justify-center font-serif text-2xl font-bold text-white/90">
          {glyph}
        </span>
      </div>
    );
  }

  const hero = variant === "hero";

  return (
    <div
      aria-hidden
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${c.from} 0%, ${c.to} 100%)` }}
    >
      <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/15" />
      <div className="absolute -right-8 -top-12 h-48 w-48 rounded-full border border-white/10" />
      <div className="absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-white/[0.06]" />
      <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-bl from-white/[0.08] to-transparent" />
      <span
        className={`pointer-events-none absolute select-none font-serif font-bold leading-none text-white/[0.14] ${
          hero ? "-bottom-6 right-6 text-[12rem]" : "-bottom-4 right-5 text-[7rem]"
        }`}
      >
        {glyph}
      </span>
      {hero && (
        <div className="absolute left-5 top-5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.24em] text-white/65">
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: c.accent }} />
          Tianjin Energy · Culture
        </div>
      )}
      {hero && (
        <div className="absolute bottom-6 left-6 right-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-white/60">
            Culture &amp; Entertainment
          </p>
          <p className="mt-1.5 line-clamp-2 font-serif text-2xl font-bold text-white sm:text-3xl">
            {title}
          </p>
        </div>
      )}
    </div>
  );
}
