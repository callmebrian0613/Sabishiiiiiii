"use client";

import { useState, useTransition } from "react";
import { updateSessionNote } from "@/app/actions/session";

/**
 * Ghi chú cho cả buổi tập. Dùng ở 2 nơi: trong lúc tập và ở trang xem lại.
 * Trống thì chỉ là một dòng chữ nhỏ, không chiếm chỗ.
 */
export function SessionNote({ sessionId, note }: { sessionId: string; note: string | null }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note ?? "");
  const [saved, setSaved] = useState(note);
  const [pending, startTransition] = useTransition();

  function save() {
    const value = text.trim();
    startTransition(async () => {
      await updateSessionNote(sessionId, value);
      setSaved(value || null);
      setEditing(false);
    });
  }

  if (!editing) {
    return saved ? (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="w-full rounded-lg border border-gray-100 bg-white p-3 text-left"
      >
        <span className="mb-0.5 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Ghi chú buổi tập</span>
          <span className="text-[13px] font-medium text-primary">Sửa</span>
        </span>
        <span className="block whitespace-pre-wrap text-sm text-gray-800">{saved}</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex min-h-11 w-full items-center justify-center text-[13px] font-medium text-primary"
      >
        + Ghi chú cho buổi tập
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-3">
      <label htmlFor="session-note" className="block text-[11px] font-medium uppercase tracking-wide text-gray-500">
        Ghi chú buổi tập
      </label>
      <textarea
        id="session-note"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        maxLength={1000}
        autoFocus
        placeholder="Hôm nay thấy thế nào? Có gì cần nhớ cho buổi sau?"
        className="w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-base text-gray-900 focus:border-primary-400 focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setText(saved ?? "");
            setEditing(false);
          }}
          className="min-h-11 flex-1 rounded-md border border-gray-200 text-sm font-medium text-gray-700"
        >
          Hủy
        </button>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="min-h-11 flex-1 rounded-md bg-primary text-sm font-medium text-white disabled:bg-primary-200"
        >
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
      </div>
    </div>
  );
}
