"use client";

import { useTransition } from "react";
import { startSession } from "@/app/actions/session";
import { unlockAudio } from "@/lib/client/alerts";

export function StartSessionButton({ planDayId, resume }: { planDayId: string; resume?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        unlockAudio(); // thao tác người dùng → iOS cho phép bíp ở đồng hồ nghỉ
        startTransition(() => startSession(planDayId)); // action tự redirect sang /session/[id]
      }}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-white active:bg-primary-600 disabled:bg-primary-200"
    >
      {pending ? "Đang mở…" : resume ?? "Bắt đầu buổi tập"}
    </button>
  );
}
