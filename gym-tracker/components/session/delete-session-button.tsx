"use client";

import { useState, useTransition } from "react";
import { deleteSession } from "@/app/actions/session";

/** Xóa buổi tập — 2 bước để tránh chạm nhầm. */
export function DeleteSessionButton({ sessionId }: { sessionId: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirm) {
    return (
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="min-h-11 w-full text-sm font-medium text-danger"
      >
        Xóa buổi tập này
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-lg bg-danger-bg p-3">
      <p className="text-[13px] text-danger">Xóa vĩnh viễn buổi tập và mọi set đã ghi? Không hoàn tác được.</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setConfirm(false)}
          className="min-h-11 flex-1 rounded-md border border-gray-200 bg-white text-sm font-medium text-gray-700"
        >
          Giữ lại
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => deleteSession(sessionId))}
          className="min-h-11 flex-1 rounded-md bg-danger text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "Đang xóa…" : "Xóa"}
        </button>
      </div>
    </div>
  );
}
