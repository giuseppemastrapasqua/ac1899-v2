"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NewsAutoRefresh({ intervalMs = 5 * 60 * 1000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const interval = intervalMs;
    let lastRefresh = Date.now();
    function refreshIfDue() {
      const now = Date.now();
      if (document.hidden || now - lastRefresh < interval) return;
      lastRefresh = now;
      router.refresh();
    }
    const timer = window.setInterval(refreshIfDue, interval);
    document.addEventListener("visibilitychange", refreshIfDue);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfDue);
    };
  }, [router, intervalMs]);

  return null;
}
