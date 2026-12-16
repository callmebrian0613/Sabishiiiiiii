"use client";

import type { Equipment } from "@prisma/client";
import { useId, useState, useTransition } from "react";
import { logSet } from "@/app/actions/session";
import { formatPace, paceSecPerKm, speedKmh } from "@/lib/format";

const INCLINE: Equipment[] = ["TREADMILL"];
const RESISTANCE: Equipment[] = ["STATIONARY_BIKE", "ELLIPTICAL", "ROWING_MACHINE", "STAIR_CLIMBER"];

type Prefill = {
  durationSec: number | null;
  distanceM?: number | null;
  incline?: number | null;
  resistanceLevel?: number | null;
} | null;

const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

/** AC-7: ghi cardio — thời gian, quãng đường, nhịp tim, độ dốc / kháng lực, calo; pace tự tính. */
export function CardioForm({
  sessionId,
  slug,
  equipment,
  again,
  prefill,
  targetDurationSec,
  targetDistanceM,
}: {
  sessionId: string;
  slug: string;
  equipment: Equipment;
  again: boolean;
  prefill: Prefill;
  targetDurationSec: number | null;
  targetDistanceM: number | null;
}) {
  const startSec = prefill?.durationSec ?? targetDurationSec;
  const startM = prefill?.distanceM ?? targetDistanceM;
  const [minutes, setMinutes] = useState(startSec ? String(Math.round(startSec / 60)) : "");
  const [km, setKm] = useState(startM ? String(+(startM / 1000).toFixed(2)) : "");
  const [avgHr, setAvgHr] = useState("");
  const [maxHr, setMaxHr] = useState("");
  const [kcal, setKcal] = useState("");
  const [incline, setIncline] = useState(prefill?.incline != null ? String(prefill.incline) : "");
  const [level, setLevel] = useState(prefill?.resistanceLevel != null ? String(prefill.resistanceLevel) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const durSec = (num(minutes) ?? 0) * 60;
  const distM = (num(km) ?? 0) * 1000;
  const pace = paceSecPerKm(durSec, distM);
  const speed = speedKmh(pace);

  function submit() {
    setError(null);
    const m = num(minutes);
    if (m == null || !Number.isFinite(m)) return setError("Nhập thời gian tập (phút)");
    startTransition(async () => {
      const r = await logSet({
        sessionId,
        librarySlug: slug,
        durationSec: Math.round(m * 60),
        distanceKm: num(km),
        avgHeartRate: num(avgHr),
        maxHeartRate: num(maxHr),
        caloriesBurned: num(kcal),
        incline: INCLINE.includes(equipment) ? num(incline) : null,
        resistanceLevel: RESISTANCE.includes(equipment) ? num(level) : null,
      });
      if (!r.ok) setError(r.error);
    });
  }

  return (
    <div className="space-y-3 border-t border-gray-100 bg-gray-50 p-3">
      <p className="text-[13px] font-medium text-gray-700">{again ? "Ghi thêm 1 lần" : "Ghi buổi cardio"}</p>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Thời gian (phút)" value={minutes} onChange={setMinutes} inputMode="decimal" />
        <Field label="Quãng đường (km)" value={km} onChange={setKm} inputMode="decimal" />
      </div>

      <p className="rounded-md bg-white px-3 py-2 text-center text-sm text-gray-700" aria-live="polite">
        Pace <span className="font-semibold text-gray-900">{formatPace(pace)}</span>
        {speed != null && (
          <>
            {" "}· <span className="font-semibold text-gray-900">{speed} km/h</span>
          </>
        )}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Field label="Nhịp tim TB" value={avgHr} onChange={setAvgHr} inputMode="numeric" />
        <Field label="Nhịp tim max" value={maxHr} onChange={setMaxHr} inputMode="numeric" />
        <Field label="Calo (kcal)" value={kcal} onChange={setKcal} inputMode="numeric" />
        {INCLINE.includes(equipment) && (
          <Field label="Độ dốc (%)" value={incline} onChange={setIncline} inputMode="decimal" />
        )}
        {RESISTANCE.includes(equipment) && (
          <Field label="Mức kháng lực" value={level} onChange={setLevel} inputMode="numeric" />
        )}
      </div>

      {error && <p className="text-[13px] text-danger">{error}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className={`min-h-12 w-full rounded-md text-sm font-semibold disabled:opacity-60 ${
          again ? "border border-primary text-primary" : "bg-primary text-white active:bg-primary-600"
        }`}
      >
        {pending ? "Đang lưu…" : "✓ Lưu cardio"}
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  inputMode: "decimal" | "numeric";
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium text-gray-700">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode}
        autoComplete="off"
        className="min-h-12 w-full rounded-md border border-gray-200 bg-white px-3 text-lg font-medium text-gray-900 focus:border-primary-400 focus:outline-none"
      />
    </div>
  );
}
