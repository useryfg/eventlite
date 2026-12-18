"use client";

import { useState } from "react";
import { CheckIcon, ShareIcon } from "./icons";

/** 复制当前页面链接。移动端优先调起系统分享面板，桌面端复制到剪贴板。 */
export function ShareButton({ title }: { title?: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handle() {
    setFailed(false);
    const url = window.location.href;

    // 桌面端（含 Windows 上的 Edge/Chrome）虽暴露 navigator.share，但会弹出系统分享面板，
    // 对「分享链接」来说多余且可能挂起。只有触屏设备才调用原生分享。
    const isTouchDevice =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    if (isTouchDevice && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: title || document.title, url });
        return;
      } catch (err) {
        // 用户主动关闭系统分享面板，不算失败
        if (err instanceof DOMException && err.name === "AbortError") return;
        // 其他错误继续走复制链接的降级路径
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // 降级：老浏览器、非安全上下文或被拒绝的剪贴板权限
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) {
          setCopied(true);
          setTimeout(() => setCopied(false), 2200);
        } else {
          setFailed(true);
        }
      } catch {
        setFailed(true);
      }
    }
  }

  return (
    <button
      type="button"
      onClick={handle}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
    >
      {copied ? (
        <CheckIcon className="h-3.5 w-3.5 text-brand-600" />
      ) : (
        <ShareIcon className="h-3.5 w-3.5" />
      )}
      {copied ? "链接已复制" : failed ? "复制失败，请复制地址栏" : "分享"}
    </button>
  );
}
