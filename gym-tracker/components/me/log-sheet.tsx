"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BodyLogForm, type DayEnergyHint, type DayEntry } from "@/components/me/body-forms";

/**
 * Bottom sheet ghi chỉ số — mở bằng URL ?log=YYYY-MM-DD (nút "+ Ghi hôm nay", dòng nhật ký…),
 * đóng = quay lại /me. Lưu thành công thì tự đóng.
 */
export function LogSheet({
  date,
  entries,
  energy,
  today,
  openMeasures,
}: {
  date: string;
  entries: Record<string, DayEntry>;
  energy: Record<string, DayEnergyHint>;
  today: string;
  openMeasures: boolean;
}) {
  const router = useRouter();
  const close = () => router.replace("/me", { scroll: false });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.replace("/me", { scroll: false });
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [router]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-gray-900/40" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ghi chỉ số"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[480px] flex-col rounded-t-xl bg-white shadow-xl"
      >
        <header className="relative flex items-center justify-between border-b border-gray-100 px-4 pb-2 pt-3">
          <span className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-gray-200" aria-hidden />
          <h2 className="text-base font-semibold text-gray-900">Ghi chỉ số</h2>
          <button type="button" onClick={close} aria-label="Đóng" className="-mr-2 flex size-11 items-center justify-center text-gray-600">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <BodyLogForm
            entries={entries}
            energy={energy}
            today={today}
            initialDate={date}
            openMeasures={openMeasures}
            onSaved={close}
          />
        </div>
      </div>
    </div>
  );
}
