"use client";

import type { Equipment } from "@prisma/client";
import { useEffect, useState, useTransition } from "react";
import { finishSession, recordRest } from "@/app/actions/session";
import { ExerciseLogCard } from "@/components/session/exercise-log-card";
import { RestTimer, type RestTimerState } from "@/components/session/rest-timer";
import { SessionNote } from "@/components/session/session-note";
import { useWakeLock } from "@/lib/client/use-wake-lock";

export type LoggedSet = {
  id: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  durationSec: number | null;
  notes: string | null;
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
  note,
  exercises,
}: {
  sessionId: string;
  startedAt: number;
  title: string;
  note: string | null;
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

  const isDone = (e: LoggerExercise) =>
    e.mode === "cardio" ? e.sets.length > 0 : (e.targetSets ?? 0) > 0 && e.sets.length >= (e.targetSets ?? 0);
  const activeSlug = exercises.find((e) => !isDone(e))?.slug ?? null;

  // Đóng đồng hồ nghỉ → cuộn tới bài đang tập (có thể đã chuyển sang bài kế tiếp)
  function scrollToActive() {
    if (!activeSlug) return;
    requestAnimationFrame(() =>
      document.getElementById(`ex-${activeSlug}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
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
          <ExerciseLogCard
            key={ex.slug}
            ex={ex}
            sessionId={sessionId}
            active={ex.slug === activeSlug}
            onLogged={(id, n, at) => onLogged(i, id, n, at)}
          />
        ))}
      </ol>

      <SessionNote sessionId={sessionId} note={note} />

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
            scrollToActive();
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
