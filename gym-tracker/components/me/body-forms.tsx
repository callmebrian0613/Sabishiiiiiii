"use client";

import { useActionState, useId, useState } from "react";
import { saveBodyEntry, saveProfile, type BodyFormState } from "@/app/actions/body";

export type DayEntry = {
  weightKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  calfCm: number | null;
  caloriesIn: number | null;
  caloriesOut: number | null;
};

const MEASURES: { name: keyof DayEntry; label: string }[] = [
  { name: "chestCm", label: "Ngực" },
  { name: "waistCm", label: "Eo" },
  { name: "armCm", label: "Tay" },
  { name: "thighCm", label: "Đùi" },
  { name: "calfCm", label: "Bắp chân" },
];

/** Ghi chỉ số 1 ngày. Đổi ngày → điền sẵn dữ liệu đã có của ngày đó (để sửa / ghi bù). */
export function BodyLogForm({
  entries,
  today,
  initialDate,
}: {
  entries: Record<string, DayEntry>;
  today: string;
  initialDate: string;
}) {
  const [date, setDate] = useState(initialDate);
  const [state, action, pending] = useActionState(saveBodyEntry, null);
  const e = entries[date];
  const hasMeasures = MEASURES.some((m) => e?.[m.name] != null);
  const [showMeasures, setShowMeasures] = useState(hasMeasures);
  const dateId = useId();

  return (
    <form id="log" action={action} className="scroll-mt-4 space-y-4 rounded-lg border border-gray-100 bg-white p-4">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-sm font-semibold text-gray-900">Ghi chỉ số</h2>
        <div className="w-40">
          <label htmlFor={dateId} className="mb-1 block text-[13px] font-medium text-gray-700">
            Ngày
          </label>
          <input
            id={dateId}
            type="date"
            name="date"
            value={date}
            max={today}
            onChange={(ev) => {
              if (!ev.target.value) return;
              setDate(ev.target.value);
              setShowMeasures(MEASURES.some((m) => entries[ev.target.value]?.[m.name] != null));
            }}
            className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-2 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
          />
        </div>
      </div>

      {/* key = ngày → đổi ngày thì các ô nhận lại giá trị mặc định của ngày đó */}
      <div key={date} className="space-y-4">
        <Field label="Cân nặng (kg)" name="weightKg" value={e?.weightKg} big />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Calo nạp (kcal)" name="caloriesIn" value={e?.caloriesIn} numeric />
          <Field label="Calo đốt (kcal)" name="caloriesOut" value={e?.caloriesOut} numeric hint="Cả ngày, gồm khi tập" />
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowMeasures((s) => !s)}
            aria-expanded={showMeasures}
            className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-gray-900"
          >
            Số đo vòng (cm)
            <svg
              viewBox="0 0 24 24"
              className={`size-5 text-gray-400 transition-transform ${showMeasures ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {/* Ẩn bằng CSS (không gỡ khỏi form) để giá trị cũ vẫn được gửi khi lưu */}
          <div className={`grid grid-cols-3 gap-3 pt-1 ${showMeasures ? "" : "hidden"}`}>
            {MEASURES.map((m) => (
              <Field key={m.name} label={m.label} name={m.name} value={e?.[m.name]} />
            ))}
          </div>
        </div>
      </div>

      {state?.error && <p className="rounded-md bg-danger-bg px-3 py-2 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="rounded-md bg-success-bg px-3 py-2 text-[13px] text-success">✓ {state.message}</p>}

      <button
        disabled={pending}
        className="min-h-12 w-full rounded-md bg-primary text-sm font-semibold text-white active:bg-primary-600 disabled:bg-primary-200"
      >
        {pending ? "Đang lưu…" : e ? "Cập nhật" : "Lưu"}
      </button>
      <p className="text-center text-[11px] text-gray-500">Để trống ô nào là xóa giá trị đó.</p>
    </form>
  );
}

export function ProfileForm({
  heightCm,
  startWeightKg,
  defaultRestSec,
}: {
  heightCm: number | null;
  startWeightKg: number | null;
  defaultRestSec: number;
}) {
  const [state, action, pending] = useActionState(saveProfile, null as BodyFormState);
  return (
    <form action={action} className="space-y-4 rounded-lg border border-gray-100 bg-white p-4">
      <h2 className="text-sm font-semibold text-gray-900">Hồ sơ</h2>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Chiều cao (cm)" name="heightCm" value={heightCm} />
        <Field label="Cân lúc đầu (kg)" name="startWeightKg" value={startWeightKg} />
        <Field label="Nghỉ mặc định (giây)" name="defaultRestSec" value={defaultRestSec} numeric />
      </div>
      <p className="text-[11px] text-gray-500">
        Chiều cao để tính BMI. Cân lúc đầu để trống thì lấy lần cân đầu tiên. Nghỉ mặc định dùng khi bài tập chưa đặt thời gian nghỉ.
      </p>
      {state?.error && <p className="rounded-md bg-danger-bg px-3 py-2 text-[13px] text-danger">{state.error}</p>}
      {state?.ok && <p className="rounded-md bg-success-bg px-3 py-2 text-[13px] text-success">✓ {state.message}</p>}
      <button
        disabled={pending}
        className="min-h-11 w-full rounded-md border border-primary text-sm font-medium text-primary disabled:opacity-60"
      >
        {pending ? "Đang lưu…" : "Lưu hồ sơ"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  value,
  numeric = false,
  big = false,
  hint,
}: {
  label: string;
  name: string;
  value: number | null | undefined;
  numeric?: boolean;
  big?: boolean;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        name={name}
        defaultValue={value ?? ""}
        inputMode={numeric ? "numeric" : "decimal"}
        autoComplete="off"
        className={`min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-gray-900 focus:border-primary-400 focus:outline-none ${
          big ? "min-h-12 text-xl font-semibold" : "text-base"
        }`}
      />
      {hint && <p className="mt-1 text-[11px] text-gray-500">{hint}</p>}
    </div>
  );
}
