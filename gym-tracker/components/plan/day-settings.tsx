"use client";

import { useActionState, useState } from "react";
import { updateDay, type FormState } from "@/app/actions/plan";

/** Tên buổi + bật/tắt ngày nghỉ. Tắt ngày nghỉ không xóa bài — bật lại là bài hiện lại. */
export function DaySettings({
  planDayId,
  label,
  restDay,
}: {
  planDayId: string;
  label: string | null;
  restDay: boolean;
}) {
  const [rest, setRest] = useState(restDay);
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const r = await updateDay(prev, fd);
    if (r?.ok) setDirty(false); // lưu xong → ẩn nút Lưu
    return r;
  }, null);

  return (
    <form
      action={action}
      onChange={() => setDirty(true)}
      className="space-y-3 rounded-lg border border-gray-100 bg-white p-4"
    >
      <input type="hidden" name="planDayId" value={planDayId} />

      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
        <span>
          <span className="block text-sm font-semibold text-gray-900">Ngày nghỉ</span>
          <span className="block text-[13px] text-gray-600">Bài đã thêm vẫn được giữ lại</span>
        </span>
        <input
          type="checkbox"
          name="restDay"
          checked={rest}
          onChange={(e) => setRest(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className="relative h-7 w-12 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400"
        />
      </label>

      {!rest && (
        <div>
          <label htmlFor="day-label" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Tên buổi (tùy chọn)
          </label>
          <input
            id="day-label"
            name="label"
            defaultValue={label ?? ""}
            maxLength={40}
            className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
          />
        </div>
      )}
      {rest && <input type="hidden" name="label" value={label ?? ""} />}

      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}

      {dirty && (
        <button
          disabled={pending}
          className="min-h-11 w-full rounded-md bg-primary text-sm font-medium text-white disabled:bg-primary-200"
        >
          {pending ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      )}
    </form>
  );
}
