import Link from "next/link";

export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-br from-brand-500 via-brand-700 to-brand-950 text-white shadow-sm shadow-brand-900/20 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="none" aria-hidden="true">
        <path d="M13.2 2.2 5 13.6h5.6L9.4 21.8 18.6 9.9H13l.2-7.7Z" fill="currentColor" />
        <circle cx="19.2" cy="4.6" r="1.6" fill="#f6c453" />
      </svg>
    </span>
  );
}

export function Brand({
  href = "/",
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`group inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark />
      <span className="leading-none">
        <span className="block text-[15px] font-bold tracking-wide text-slate-900">
          天津能源 · 文娱
        </span>
        <span className="mt-1 hidden whitespace-nowrap text-[10px] font-medium tracking-[0.14em] text-slate-400 sm:block">
          CULTURE &amp; ENTERTAINMENT
        </span>
      </span>
    </Link>
  );
}
