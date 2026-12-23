"use client";

import type { Sex } from "@prisma/client";
import { useActionState, useId, useState } from "react";
import { saveBodyEntry, saveProfile, type BodyFormState } from "@/app/actions/body";
import { ACTIVITY_LEVELS } from "@/lib/energy";
import { formatSleep, QUALITY_LABEL, sleepMinutes, sleepVerdict } from "@/lib/sleep";

export type DayEntry = {
  weightKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  calfCm: number | null;
  caloriesIn: number | null;
  caloriesOut: number | null;
  bedTime: string | null;
  wakeTime: string | null;
  sleepMinutes: number | null;
  quality: number | null;
};

/** Ước tính năng lượng theo ngày (server tính sẵn) — để gợi ý thay vì bắt người dùng tự biết. */
export type DayEnergyHint = { burn: number; target: number };

type MeasureKey = "chestCm" | "waistCm" | "armCm" | "thighCm" | "calfCm";

const MEASURES: { name: MeasureKey; label: string }[] = [
  { name: "chestCm", label: "Ngực" },
  { name: "waistCm", label: "Eo" },
  { name: "armCm", label: "Tay" },
  { name: "thighCm", label: "Đùi" },
  { name: "calfCm", label: "Bắp chân" },
];

const kcal = (v: number) => v.toLocaleString("vi-VN");

/** Ghi chỉ số 1 ngày (nằm trong bottom sheet). Đổi ngày → điền sẵn dữ liệu đã có của ngày đó. */
export function BodyLogForm({
  entries,
  energy,
  today,
  initialDate,
  openMeasures = false,
  onSaved,
}: {
  entries: Record<string, DayEntry>;
  energy: Record<string, DayEnergyHint>;
  today: string;
  initialDate: string;
  openMeasures?: boolean;
  onSaved?: () => void;
}) {
  const [date, setDate] = useState(initialDate);
  const [state, action, pending] = useActionState(async (prev: BodyFormState, fd: FormData) => {
    const r = await saveBodyEntry(prev, fd);
    if (r?.ok) onSaved?.();
    return r;
  }, null);
  const e = entries[date];
  const hint = energy[date];
  const [showMeasures, setShowMeasures] = useState(openMeasures || MEASURES.some((m) => e?.[m.name] != null));
  const [showWatch, setShowWatch] = useState(e?.caloriesOut != null);
  const dateId = useId();

  return (
    <form action={action} className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <p className="pb-2 text-[13px] text-gray-600">{e ? "Sửa dữ liệu đã ghi" : "Chưa có dữ liệu ngày này"}</p>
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
              const d = ev.target.value;
              if (!d) return;
              setDate(d);
              setShowMeasures(MEASURES.some((m) => entries[d]?.[m.name] != null));
              setShowWatch(entries[d]?.caloriesOut != null);
            }}
            className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-2 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
          />
        </div>
      </div>

      {/* key = ngày → đổi ngày thì các ô nhận lại giá trị mặc định của ngày đó */}
      <div key={date} className="space-y-4">
        <Field label="Cân nặng (kg)" name="weightKg" value={e?.weightKg} big />

        <Field
          label="Calo đã ăn (tuỳ chọn)"
          name="caloriesIn"
          value={e?.caloriesIn}
          numeric
          hint={
            hint
              ? `Mục tiêu ngày này ~${kcal(hint.target)} kcal · ước lượng theo bữa là đủ, không cần chính xác`
              : "Ước lượng theo bữa là đủ, không cần chính xác"
          }
        />

        {/* Calo đốt: app tự ước tính. Đồng hồ thường cho calo của BUỔI TẬP → chỉ thay phần buổi tập. */}
        <div className="rounded-md bg-gray-50 px-3 py-2">
          <p className="text-[13px] text-gray-700">
            Calo đốt:{" "}
            {hint ? (
              <span className="font-semibold text-gray-900">~{kcal(hint.burn)} kcal (app ước tính)</span>
            ) : (
              <span className="text-gray-600">điền Hồ sơ bên dưới để app tự ước tính</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => setShowWatch((s) => !s)}
            aria-expanded={showWatch}
            className="min-h-9 text-[13px] font-medium text-primary"
          >
            {showWatch ? "Ẩn" : "Có đồng hồ thông minh? Ghi calo buổi tập"}
          </button>
          {/* Ẩn bằng CSS (không gỡ khỏi form) để giá trị đang có vẫn được gửi khi lưu */}
          <div className={showWatch ? "pb-1" : "hidden"}>
            <Field
              label="Calo buổi tập từ đồng hồ (kcal)"
              name="caloriesOut"
              value={e?.caloriesOut}
              numeric
              hint="Số “Active / Workout calories” của buổi tập — app tự cộng phần cơ thể tiêu hao"
            />
          </div>
        </div>

        <SleepFields key={date} entry={e} />

        <div>
          <button
            type="button"
            onClick={() => setShowMeasures((s) => !s)}
            aria-expanded={showMeasures}
            className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-gray-900"
          >
            Số đo vòng (cm) <span className="font-normal text-gray-500">— đo mỗi tuần 1 lần</span>
            <svg
              viewBox="0 0 24 24"
              className={`ml-auto size-5 text-gray-400 transition-transform ${showMeasures ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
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
  sex,
  birthYear,
  heightCm,
  activityFactor,
  startWeightKg,
  defaultRestSec,
}: {
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  activityFactor: number;
  startWeightKg: number | null;
  defaultRestSec: number;
}) {
  const [state, action, pending] = useActionState(saveProfile, null as BodyFormState);
  return (
    <form action={action} className="space-y-5 rounded-lg border border-gray-100 bg-white p-4">
      <p className="text-[13px] text-gray-600">Dùng để ước tính calo đốt mỗi ngày và tính BMI.</p>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-gray-700">Giới tính</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["MALE", "Nam"],
              ["FEMALE", "Nữ"],
            ] as const
          ).map(([v, l]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="sex" value={v} defaultChecked={sex === v} className="peer sr-only" />
              <span className="flex min-h-11 items-center justify-center rounded-md border border-gray-200 bg-white text-sm font-medium text-gray-700 peer-checked:border-primary peer-checked:bg-primary-0 peer-checked:text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400">
                {l}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Năm sinh" name="birthYear" value={birthYear} numeric />
        <Field label="Chiều cao (cm)" name="heightCm" value={heightCm} />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-gray-700">Hằng ngày (không tính buổi tập)</legend>
        <div className="grid grid-cols-3 gap-2">
          {ACTIVITY_LEVELS.map((a) => (
            <label key={a.factor} className="cursor-pointer">
              <input
                type="radio"
                name="activityFactor"
                value={a.factor}
                defaultChecked={activityFactor === a.factor}
                className="peer sr-only"
              />
              <span className="flex min-h-16 flex-col items-center justify-center rounded-md border border-gray-200 bg-white px-1 text-center peer-checked:border-primary peer-checked:bg-primary-0 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400 [&>span:first-child]:peer-checked:text-primary">
                <span className="text-[13px] font-medium leading-tight text-gray-900">{a.label}</span>
                <span className="mt-0.5 text-[11px] leading-tight text-gray-500">{a.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Cân lúc đầu (kg)" name="startWeightKg" value={startWeightKg} hint="Trống = lần cân đầu tiên" />
        <Field label="Nghỉ mặc định (giây)" name="defaultRestSec" value={defaultRestSec} numeric hint="Khi bài chưa đặt giờ nghỉ" />
      </div>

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

/** Giấc ngủ của ĐÊM TRƯỚC ngày đang chọn — quy ước gắn vào ngày thức dậy. */
function SleepFields({ entry }: { entry: DayEntry | undefined }) {
  const [bed, setBed] = useState(entry?.bedTime ?? "");
  const [wake, setWake] = useState(entry?.wakeTime ?? "");
  const [open, setOpen] = useState(Boolean(entry?.bedTime || entry?.wakeTime));
  const mins = sleepMinutes(bed, wake);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-gray-900"
      >
        <span>
          Giấc ngủ{" "}
          <span className="font-normal text-gray-500">
            {mins != null ? `— ${formatSleep(mins)}` : "— đêm trước"}
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`size-5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Ẩn bằng CSS để giá trị đang có vẫn được gửi khi lưu */}
      <div className={open ? "space-y-3 pt-1" : "hidden"}>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="sleep-bed" className="mb-1.5 block text-[13px] font-medium text-gray-700">
              Đi ngủ lúc
            </label>
            <input
              id="sleep-bed"
              name="bedTime"
              type="time"
              value={bed}
              onChange={(ev) => setBed(ev.target.value)}
              className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-900 focus:border-primary-400 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sleep-wake" className="mb-1.5 block text-[13px] font-medium text-gray-700">
              Dậy lúc
            </label>
            <input
              id="sleep-wake"
              name="wakeTime"
              type="time"
              value={wake}
              onChange={(ev) => setWake(ev.target.value)}
              className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-900 focus:border-primary-400 focus:outline-none"
            />
          </div>
        </div>

        {mins != null && (
          <p className="rounded-md bg-gray-50 px-3 py-2 text-center text-sm text-gray-700">
            Ngủ <span className="font-semibold text-gray-900">{formatSleep(mins)}</span> · {sleepVerdict(mins).text}
          </p>
        )}

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-gray-700">Chất lượng</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((v) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="quality" value={v} defaultChecked={entry?.quality === v} className="peer sr-only" />
                <span className="flex min-h-14 flex-col items-center justify-center rounded-md border border-gray-200 bg-white px-0.5 text-center peer-checked:border-primary peer-checked:bg-primary-0 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400">
                  <span className="text-sm font-semibold text-gray-900">{v}</span>
                  <span className="text-[10px] leading-tight text-gray-500">{QUALITY_LABEL[v]}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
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
