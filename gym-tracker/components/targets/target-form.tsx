"use client";

import { useActionState, useEffect, useState } from "react";
import { createTarget, type TargetFormState } from "@/app/actions/target";
import type { ExerciseSearchItem } from "@/lib/exercises";
import { displayName } from "@/lib/labels";

type Kind = "WEIGHT" | "LIFT" | "SESSIONS_PER_WEEK";

const KINDS: { key: Kind; label: string; hint: string }[] = [
  { key: "WEIGHT", label: "Cân nặng", hint: "Tăng hay giảm tới mức nào" },
  { key: "LIFT", label: "Mức tạ", hint: "1RM ước tính cho 1 bài" },
  { key: "SESSIONS_PER_WEEK", label: "Số buổi", hint: "Tập mấy buổi mỗi tuần" },
];

const INPUT =
  "min-h-12 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-900 focus:border-primary-400 focus:outline-none";

export function TargetForm({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("WEIGHT");
  const [state, action, pending] = useActionState(async (prev: TargetFormState, fd: FormData) => {
    const r = await createTarget(prev, fd);
    if (r?.ok) setOpen(false); // lưu xong thì đóng form
    return r;
  }, null as TargetFormState);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-12 w-full rounded-md border border-dashed border-gray-300 text-sm font-medium text-gray-700"
      >
        + Đặt mục tiêu
      </button>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-lg border border-gray-100 bg-white p-4">
      <h3 className="text-sm font-semibold text-gray-900">Mục tiêu mới</h3>

      <input type="hidden" name="kind" value={kind} />
      <div className="grid grid-cols-3 gap-2">
        {KINDS.map((k) => (
          <button
            key={k.key}
            type="button"
            aria-pressed={kind === k.key}
            onClick={() => setKind(k.key)}
            className={`flex min-h-16 flex-col items-center justify-center rounded-md border px-1 text-center ${
              kind === k.key ? "border-primary bg-primary-0" : "border-gray-200 bg-white"
            }`}
          >
            <span className={`text-[13px] font-medium ${kind === k.key ? "text-primary" : "text-gray-900"}`}>{k.label}</span>
            <span className="mt-0.5 text-[11px] leading-tight text-gray-500">{k.hint}</span>
          </button>
        ))}
      </div>

      {kind === "LIFT" && <ExercisePicker />}

      <div>
        <label htmlFor="target-value" className="mb-1.5 block text-[13px] font-medium text-gray-700">
          {kind === "SESSIONS_PER_WEEK" ? "Số buổi mỗi tuần" : "Đích cần đạt (kg)"}
        </label>
        <input
          id="target-value"
          name="value"
          inputMode={kind === "SESSIONS_PER_WEEK" ? "numeric" : "decimal"}
          required
          className={INPUT}
        />
        {kind === "WEIGHT" && (
          <p className="mt-1 text-[11px] text-gray-500">
            App tự lấy cân nặng mới nhất làm mốc bắt đầu, nên đặt thấp hơn là mục tiêu giảm, cao hơn là tăng.
          </p>
        )}
      </div>

      {kind !== "SESSIONS_PER_WEEK" && (
        <div>
          <label htmlFor="target-deadline" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Hạn (tùy chọn)
          </label>
          <input id="target-deadline" name="deadline" type="date" min={today} className={INPUT} />
          <p className="mt-1 text-[11px] text-gray-500">Có hạn thì app báo khi bị chậm tiến độ.</p>
        </div>
      )}

      {state?.error && <p className="rounded-md bg-danger-bg px-3 py-2 text-[13px] text-danger">{state.error}</p>}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-12 flex-1 rounded-md border border-gray-200 text-sm font-medium text-gray-700"
        >
          Hủy
        </button>
        <button
          disabled={pending}
          className="min-h-12 flex-[2] rounded-md bg-primary text-sm font-semibold text-white disabled:bg-primary-200"
        >
          {pending ? "Đang lưu…" : "Đặt mục tiêu"}
        </button>
      </div>
    </form>
  );
}

/** Tìm bài tập cho mục tiêu mức tạ. Dùng lại API của thư viện bài tập. */
function ExercisePicker() {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<ExerciseSearchItem[]>([]);
  const [picked, setPicked] = useState<ExerciseSearchItem | null>(null);

  const enoughToSearch = !picked && q.trim().length >= 2;

  useEffect(() => {
    if (!enoughToSearch) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/exercises?q=${encodeURIComponent(q.trim())}&kind=STRENGTH`, {
          signal: ctrl.signal,
        });
        setItems(((await res.json()) as { items: ExerciseSearchItem[] }).items.slice(0, 6));
      } catch {
        /* huỷ do gõ tiếp — bỏ qua */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, enoughToSearch]);

  // Kết quả cũ không được hiện khi ô tìm đã bị xoá bớt
  const visible = enoughToSearch ? items : [];

  if (picked) {
    return (
      <div className="flex min-h-12 items-center justify-between gap-2 rounded-md border border-primary bg-primary-0 px-3">
        <input type="hidden" name="librarySlug" value={picked.slug} />
        <span className="truncate text-sm font-medium text-gray-900">{displayName(picked)}</span>
        <button type="button" onClick={() => setPicked(null)} className="shrink-0 text-[13px] font-medium text-primary">
          Đổi
        </button>
      </div>
    );
  }

  return (
    <div>
      <label htmlFor="target-exercise" className="mb-1.5 block text-[13px] font-medium text-gray-700">
        Bài tập
      </label>
      <input
        id="target-exercise"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Gõ tên bài, vd squat"
        autoComplete="off"
        className={INPUT}
      />
      {visible.length > 0 && (
        <ul className="mt-1 divide-y divide-gray-100 overflow-hidden rounded-md border border-gray-200">
          {visible.map((it) => (
            <li key={it.slug}>
              <button
                type="button"
                onClick={() => setPicked(it)}
                className="min-h-11 w-full truncate px-3 text-left text-sm text-gray-900 active:bg-gray-50"
              >
                {displayName(it)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
