"use client";

import { useEffect } from "react";

/**
 * Giữ màn hình sáng trong lúc tập (Screen Wake Lock API — iOS 16.4+, Chrome Android).
 * Trình duyệt tự nhả lock khi chuyển tab / khóa máy → xin lại khi trang hiện lại.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        if (document.visibilityState !== "visible") return;
        const l = await navigator.wakeLock.request("screen");
        if (cancelled) void l.release();
        else lock = l;
      } catch {
        /* pin yếu / bị từ chối — bỏ qua */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [active]);
}
