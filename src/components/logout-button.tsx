"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOutIcon, SpinnerIcon } from "./icons";

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handle() {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handle}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {busy ? (
        <SpinnerIcon className="h-4 w-4 animate-spin" />
      ) : (
        <LogOutIcon className="h-4 w-4" />
      )}
      {busy ? "退出中…" : "退出登录"}
    </button>
  );
}
