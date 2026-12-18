"use client";

import { useEffect } from "react";
import { AlertCircleIcon } from "@/components/icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f6f2] px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-slate-900/[0.06] bg-white p-10 text-center shadow-lift">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
          <AlertCircleIcon className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-lg font-semibold text-slate-900">页面出了点问题</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          可能是网络波动或服务暂时不可用，请稍后再试。
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          重新加载
        </button>
      </div>
    </main>
  );
}
