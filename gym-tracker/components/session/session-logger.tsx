"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { deleteSet, finishSession, logSet, recordRest } from "@/app/actions/session";
import { Chip } from "@/components/chip";
import { RestTimer, type RestTimerState } from "@/components/session/rest-timer";
import { unlockAudio } from "@/lib/client/alerts";
import { useWakeLock } from "@/lib/client/use-wake-lock";
import type { Equipment } from "@prisma/client";
import { CardioForm } from "@/components/session/cardio-form";
import { formatCardio, formatTarget } from "@/lib/format";

export type LoggedSet = {
  id: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  durationSec: number | null;
  // cardio
  distanceM: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  caloriesBurned: number | null;
  incline: number | null;
  resistanceLevel: number | null;
};

export type PreviousSet = {
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  distanceM: number | null;
  avgHeartRate: number | null;
  caloriesBurned: number | null;
  incline: number | null;
  resistanceLevel: number | null;
};

export type LoggerExercise = {
  slug: string;
  name: string;
  image: string | null;
  /** strength: kg × reps; hold: giây (plank, giãn cơ); cardio: thời gian + quãng đường + nhịp tim */
  mode: "strength" | "hold" | "cardio";
  equipment: Equipment;
  targetSets: number | null;
  targetReps: string | null;
  targetDurationSec: number | null;
  targetDistanceM: number | null;
  targetRestSec: number | null;
  restSec: number; // đã áp 3 tầng ưu tiên
  sets: LoggedSet[];
  previous: PreviousSet[];
};

const timerKey = (sessionId: string) => `gt-rest-timer:${sessionId}`;

function loadTimer(sessionId: string): RestTimerState | null {
  try {
    const raw = localStorage.getItem(timerKey(sessionId));
    if (!raw) return null;
    const t = JSON.parse(raw) as RestTimerState;
    return Date.now() - t.endAt < 10 * 60_000 ? t : null; // quá giờ > 10 phút thì bỏ
  } catch {
    return null;
  }
}

function saveTimer(sessionId: string, t: RestTimerState | null) {
  try {
    if (t) localStorage.setItem(timerKey(sessionId), JSON.stringify(t));
    else localStorage.removeItem(timerKey(sessionId));
  } catch {
    /* private mode — timer vẫn chạy, chỉ không giữ qua reload */
  }
}

export function SessionLogger({
  sessionId,
  startedAt,
  title,
  exercises,
}: {
  sessionId: string;
  startedAt: number;
  title: string;
  exercises: LoggerExercise[];
}) {
  const [timer, setTimerState] = useState<RestTimerState | null>(null);
  const [finishing, startFinish] = useTransition();
  const [confirmFinish, setConfirmFinish] = useState(false);
  useWakeLock(true);

  // Khôi phục đồng hồ nghỉ sau reload (đọc localStorage chỉ có ở client → sau khi mount)
  useEffect(() => {
    const t = loadTimer(sessionId);
    if (t) queueMicrotask(() => setTimerState(t));
  }, [sessionId]);

  const setTimer = (t: RestTimerState | null) => {
    setTimerState(t);
    saveTimer(sessionId, t);
  };

  function onLogged(exIdx: number, setId: string, setNumber: number, now: number) {
    const ex = exercises[exIdx];
    if (ex.mode === "cardio") return;
    const target = ex.targetSets ?? 0;
    const nextEx = exercises[exIdx + 1];
    const next =
      setNumber < target
        ? `${ex.name} — set ${setNumber + 1}`
        : nextEx
          ? `${nextEx.name} — set 1`
          : "Bài cuối xong — kết thúc buổi hoặc thêm set";
    setTimer({ setId, startAt: now, endAt: now + ex.restSec * 1000, nextLabel: next });
  }

  // Đếm riêng: set sức mạnh (x/y) và bài cardio đã ghi; "còn lại" gồm cả 2 để hỏi lại trước khi kết thúc
  const strength = exercises.filter((e) => e.mode !== "cardio");
  const cardioEx = exercises.filter((e) => e.mode === "cardio");
  const strengthSets = strength.reduce((n, e) => n + e.sets.length, 0);
  const targetSets = strength.reduce((n, e) => n + (e.targetSets ?? 0), 0);
  const cardioDone = cardioEx.filter((e) => e.sets.length > 0).length;
  const logged = exercises.reduce((n, e) => n + e.sets.length, 0);
  const setsLeft = strength.reduce((n, e) => n + Math.max(0, (e.targetSets ?? 0) - e.sets.length), 0);
  const cardioLeft = cardioEx.length - cardioDone;
  const remaining = setsLeft + cardioLeft;
  const remainingText = [setsLeft > 0 && `${setsLeft} set`, cardioLeft > 0 && `${cardioLeft} bài cardio`]
    .filter(Boolean)
    .join(" và ");
  const progress = [
    targetSets > 0 && `${strengthSets}/${targetSets} set`,
    cardioEx.length > 0 && `cardio ${cardioDone}/${cardioEx.length}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
          <p className="text-[13px] text-gray-600">{progress}</p>
        </div>
        <ElapsedClock startedAt={startedAt} />
      </header>

      <ol className="space-y-3">
        {exercises.map((ex, i) => (
          <ExerciseLogCard key={ex.slug} ex={ex} sessionId={sessionId} onLogged={(id, n, at) => onLogged(i, id, n, at)} />
        ))}
      </ol>

      <div className="space-y-2 pb-4 pt-2">
        {confirmFinish && logged > 0 && remaining > 0 && (
          <p className="rounded-md bg-warning-bg px-3 py-2 text-[13px] text-warning">
            Còn {remainingText} chưa tập. Vẫn kết thúc?
          </p>
        )}
        <button
          type="button"
          disabled={finishing}
          onClick={() => {
            if (logged > 0 && remaining > 0 && !confirmFinish) return setConfirmFinish(true);
            setTimer(null);
            startFinish(() => finishSession(sessionId));
          }}
          className={`min-h-12 w-full rounded-md text-sm font-medium disabled:opacity-60 ${
            logged === 0 ? "border border-gray-200 text-gray-700" : "bg-primary text-white active:bg-primary-600"
          }`}
        >
          {finishing ? "Đang lưu…" : logged === 0 ? "Hủy buổi tập" : confirmFinish ? "Vẫn kết thúc" : "Kết thúc buổi tập"}
        </button>
      </div>

      {timer && (
        <RestTimer
          timer={timer}
          onAdjust={(d) => setTimer({ ...timer, endAt: Math.max(Date.now() + 1000, timer.endAt + d * 1000) })}
          onClose={(actual) => {
            setTimer(null);
            void recordRest(timer.setId, actual);
          }}
        />
      )}
    </div>
  );
}

function ElapsedClock({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - startedAt) / 1000));
  const hh = Math.floor(s / 3600);
  const text = `${hh ? `${hh}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(hh ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;
  return (
    <div className="rounded-md bg-primary-50 px-3 py-1.5 text-right">
      <p className="text-[11px] text-primary">Thời gian</p>
      <p className="text-base font-semibold tabular-nums text-primary">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

const INPUT =
  "min-h-12 w-full rounded-md border border-gray-200 bg-white px-2 text-center text-lg font-medium text-gray-900 focus:border-primary-400 focus:outline-none";

function fmtSet(s: { weightKg: number | null; reps: number | null; durationSec: number | null }) {
  const kg = s.weightKg != null ? `${+s.weightKg.toFixed(2)}kg` : "";
  if (s.durationSec != null && s.reps == null) return [kg, `${s.durationSec}s`].filter(Boolean).join(" × ");
  return kg ? `${kg} × ${s.reps}` : `${s.reps} reps`;
}

function ExerciseLogCard({
  ex,
  sessionId,
  onLogged,
}: {
  ex: LoggerExercise;
  sessionId: string;
  onLogged: (setId: string, setNumber: number, at: number) => void;
}) {
  const last = ex.sets.at(-1);
  const prevSame = ex.previous[ex.sets.length] ?? ex.previous.at(-1);
  const repsFromTarget = ex.targetReps?.match(/\d+/)?.[0] ?? "";

  // Điền sẵn: set vừa tập → cùng set lần trước → mục tiêu
  const [kg, setKg] = useState(() => String(last?.weightKg ?? prevSame?.weightKg ?? ""));
  const [reps, setReps] = useState(() => String(last?.reps ?? prevSame?.reps ?? repsFromTarget));
  const [secs, setSecs] = useState(() => String(last?.durationSec ?? prevSame?.durationSec ?? ex.targetDurationSec ?? ""));
  const [rpe, setRpe] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const cardio = ex.mode === "cardio";
  const target = cardio ? 1 : (ex.targetSets ?? 0); // cardio: ghi 1 lần là xong (có thể ghi thêm)
  const done = target > 0 && ex.sets.length >= target;
  const nextNumber = ex.sets.length + 1;
  const line = (s: Parameters<typeof formatCardio>[0] & Parameters<typeof fmtSet>[0]) =>
    cardio ? formatCardio(s) : fmtSet(s);

  function submit() {
    unlockAudio(); // trong thao tác người dùng → iOS cho phát tiếng bíp lúc hết giờ nghỉ
    setError(null);
    const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
    startTransition(async () => {
      const r = await logSet({
        sessionId,
        librarySlug: ex.slug,
        weightKg: num(kg),
        reps: ex.mode === "strength" ? num(reps) : null,
        durationSec: ex.mode === "hold" ? num(secs) : null,
        rpe: num(rpe),
      });
      if (!r.ok) return setError(r.error);
      setRpe("");
      onLogged(r.setId, r.setNumber, Date.now());
    });
  }

  return (
    <li className={`overflow-hidden rounded-lg border bg-white ${done ? "border-success" : "border-gray-100"}`}>
      <div className="flex items-center gap-3 p-3">
        <Link href={`/exercise/${ex.slug}`} className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
          {ex.image && <Image src={ex.image} alt="" fill sizes="48px" className="object-cover" />}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900">{ex.name}</p>
          <p className="text-xs text-gray-600">{formatTarget(ex) || "Không đặt mục tiêu"}</p>
        </div>
        {cardio
          ? done && <Chip tone="success">✓ Đã ghi</Chip>
          : target > 0 && (
              <Chip tone={done ? "success" : "neutral"}>
                {done ? "✓ " : ""}
                {ex.sets.length}/{target}
              </Chip>
            )}
      </div>

      {ex.previous.length > 0 && (
        <p className="border-t border-gray-100 px-3 py-2 text-xs text-gray-600">
          Lần trước: {ex.previous.map(line).join(cardio ? " | " : " · ")}
        </p>
      )}

      {ex.sets.length > 0 && (
        <ul className="border-t border-gray-100">
          {ex.sets.map((s) => (
            <li key={s.id} className="flex min-h-11 items-center gap-3 px-3 text-sm">
              <span className="w-12 shrink-0 text-gray-500">{cardio ? `Lần ${s.setNumber}` : `Set ${s.setNumber}`}</span>
              <span className="flex-1 font-medium text-gray-900">
                {line(s)}
                {s.rpe != null && <span className="ml-2 text-xs font-normal text-gray-500">RPE {s.rpe}</span>}
              </span>
              {confirmDel === s.id ? (
                <button
                  type="button"
                  onClick={() => startTransition(() => deleteSet(s.id))}
                  className="min-h-11 px-2 text-xs font-medium text-danger"
                >
                  Xóa set?
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Xóa set ${s.setNumber}`}
                  onClick={() => setConfirmDel(s.id)}
                  className="flex size-11 items-center justify-center text-gray-400"
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {cardio ? (
        <CardioForm
          key={ex.sets.length} // ghi xong → form mới, điền sẵn từ lần vừa ghi
          sessionId={sessionId}
          slug={ex.slug}
          equipment={ex.equipment}
          again={done}
          prefill={last ?? ex.previous[0] ?? null}
          targetDurationSec={ex.targetDurationSec}
          targetDistanceM={ex.targetDistanceM}
        />
      ) : (
        <div className="space-y-2 border-t border-gray-100 bg-gray-50 p-3">
          <p className="text-[13px] font-medium text-gray-700">
            {done ? `Thêm set ${nextNumber}` : `Set ${nextNumber}`}
          </p>
          <div className={`grid gap-2 ${ex.mode === "strength" ? "grid-cols-[1fr_1fr_76px]" : "grid-cols-[1fr_1fr]"}`}>
            <NumField label="Kg" value={kg} onChange={setKg} inputMode="decimal" />
            {ex.mode === "strength" ? (
              <NumField label="Reps" value={reps} onChange={setReps} inputMode="numeric" />
            ) : (
              <NumField label="Giây" value={secs} onChange={setSecs} inputMode="numeric" />
            )}
            {ex.mode === "strength" && (
              <div>
                <label className="mb-1 block text-center text-[11px] font-medium text-gray-700" htmlFor={`rpe-${ex.slug}`}>
                  RPE
                </label>
                <select
                  id={`rpe-${ex.slug}`}
                  value={rpe}
                  onChange={(e) => setRpe(e.target.value)}
                  className="min-h-12 w-full rounded-md border border-gray-200 bg-white px-1 text-center text-base text-gray-900 focus:border-primary-400 focus:outline-none"
                >
                  <option value="">—</option>
                  {[6, 7, 8, 9, 10].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {error && <p className="text-[13px] text-danger">{error}</p>}
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className={`min-h-12 w-full rounded-md text-sm font-semibold disabled:opacity-60 ${
              done ? "border border-primary text-primary" : "bg-primary text-white active:bg-primary-600"
            }`}
          >
            {pending ? "Đang lưu…" : "✓ Xong set"}
          </button>
        </div>
      )}
    </li>
  );
}

function NumField({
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
  return (
    <label className="block">
      <span className="mb-1 block text-center text-[11px] font-medium text-gray-700">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode={inputMode}
        autoComplete="off"
        className={INPUT}
      />
    </label>
  );
}
