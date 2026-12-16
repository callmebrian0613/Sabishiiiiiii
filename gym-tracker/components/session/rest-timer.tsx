"use client";

import { useEffect, useRef, useState } from "react";
import {
  beep,
  notificationsSupported,
  notify,
  requestNotificationPermission,
  vibrate,
} from "@/lib/client/alerts";

export type RestTimerState = {
  setId: string;
  startAt: number; // ms
  endAt: number; // ms — tính theo mốc thời gian, không đếm tick → khóa máy / chuyển app vẫn đúng
  nextLabel: string;
};

function mmss(totalSec: number) {
  const s = Math.max(0, Math.abs(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** AC-6: đếm ngược nghỉ giữa set, +15s / −15s / Bỏ qua, hết giờ → bíp + rung + thông báo. */
export function RestTimer({
  timer,
  onAdjust,
  onClose,
}: {
  timer: RestTimerState;
  onAdjust: (deltaSec: number) => void;
  onClose: (actualRestSec: number) => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const alertedFor = useRef<number | null>(null);
  const [perm, setPerm] = useState<string>(() =>
    notificationsSupported() ? Notification.permission : "unsupported",
  );

  useEffect(() => {
    const tick = () => {
      const t = Date.now();
      setNow(t);
      // Báo 1 lần cho mỗi mốc kết thúc (nếu +15s sau khi hết giờ thì sẽ báo lại ở mốc mới)
      if (t >= timer.endAt && alertedFor.current !== timer.endAt) {
        alertedFor.current = timer.endAt;
        beep();
        vibrate();
        notify("Hết giờ nghỉ 💪", timer.nextLabel);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timer.endAt, timer.nextLabel]);

  const total = Math.max(1, Math.round((timer.endAt - timer.startAt) / 1000));
  const remaining = Math.ceil((timer.endAt - now) / 1000);
  const done = remaining <= 0;
  const progress = done ? 1 : 1 - remaining / total;
  const R = 88;
  const C = 2 * Math.PI * R;
  const close = () => onClose(Math.round((Date.now() - timer.startAt) / 1000));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đồng hồ nghỉ"
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 sm:p-4"
    >
      <div className="flex h-full w-full flex-col bg-white px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] sm:h-auto sm:max-w-[400px] sm:rounded-lg">
        <p className="text-center text-[13px] font-medium text-gray-600">{done ? "Hết giờ nghỉ" : "Nghỉ giữa set"}</p>

        <div className="relative mx-auto my-8 size-56 sm:my-6">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
            <circle cx="100" cy="100" r={R} fill="none" stroke="var(--gray-100)" strokeWidth="10" />
            <circle
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke={done ? "var(--green-500)" : "var(--primary-500)"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              className="transition-[stroke-dashoffset] duration-200"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`text-5xl font-semibold tabular-nums ${done ? "text-success" : "text-gray-900"}`}
              aria-live="off"
            >
              {done ? `+${mmss(-remaining)}` : mmss(remaining)}
            </span>
            <span className="mt-1 text-[13px] text-gray-600">{done ? "quá giờ" : `/ ${mmss(total)}`}</span>
          </div>
        </div>

        <p className="text-center text-sm text-gray-800">
          <span className="text-gray-600">Tiếp theo:</span> {timer.nextLabel}
        </p>

        <div className="mt-auto space-y-3 pt-8 sm:mt-6">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onAdjust(-15)}
              disabled={done}
              className="min-h-12 rounded-md border border-primary text-base font-medium text-primary disabled:border-gray-200 disabled:text-gray-400"
            >
              −15s
            </button>
            <button
              type="button"
              onClick={() => onAdjust(15)}
              className="min-h-12 rounded-md border border-primary text-base font-medium text-primary"
            >
              +15s
            </button>
          </div>
          <button
            type="button"
            onClick={close}
            className={`min-h-12 w-full rounded-md text-base font-medium ${
              done ? "bg-primary text-white active:bg-primary-600" : "border border-gray-200 text-gray-700"
            }`}
          >
            {done ? "Vào set tiếp" : "Bỏ qua nghỉ"}
          </button>

          {perm === "default" && (
            <button
              type="button"
              onClick={async () => setPerm(await requestNotificationPermission())}
              className="min-h-11 w-full text-[13px] font-medium text-primary"
            >
              Bật thông báo khi hết giờ (lúc khóa màn hình)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
