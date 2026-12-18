"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGridIcon, PlusIcon } from "./icons";

const ITEMS = [
  { href: "/dashboard", label: "活动管理", Icon: LayoutGridIcon },
  { href: "/dashboard/events/new", label: "新建活动", Icon: PlusIcon },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard/events/new") return pathname === href;
  return (
    pathname === "/dashboard" ||
    (pathname.startsWith("/dashboard/events") && pathname !== "/dashboard/events/new")
  );
}

export function DashboardNav({
  variant = "vertical",
}: {
  variant?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();

  if (variant === "horizontal") {
    return (
      <nav className="flex items-center gap-1" aria-label="后台导航">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-50 text-brand-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-brand-600" : "text-slate-400"}`} />
              {label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="mt-2 flex flex-col gap-1 px-3" aria-label="后台导航">
      {ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-brand-50 text-brand-800"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Icon className={`h-[18px] w-[18px] ${active ? "text-brand-600" : "text-slate-400"}`} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
