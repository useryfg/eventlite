"use client";

import { useEffect } from "react";

/** 公开页挂载后上报一次访问，用于来源统计 */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`/api/events/${slug}/view`, {
        method: "POST",
        keepalive: true,
      }).catch(() => {
        /* 统计失败不影响页面 */
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [slug]);

  return null;
}
