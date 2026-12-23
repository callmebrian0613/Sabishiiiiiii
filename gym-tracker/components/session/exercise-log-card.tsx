"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { deleteSet, logSet, updateSetNote } from "@/app/actions/session";
import { Chip } from "@/components/chip";
import { CardioForm } from "@/components/session/cardio-form";
import type { LoggedSet, LoggerExercise, PreviousSet } from "@/components/session/session-logger";
import { unlockAudio } from "@/lib/client/alerts";
import { formatCardio, formatTarget } from "@/lib/format";

/**
 * Thẻ 1 bài trong buổi tập — dạng BẢNG SET để không nhầm rep giữa các set:
 *   Set | Lần trước | Kg | Reps | ✓
 * - set đã xong: nền xanh + ✓ (chạm để xóa nếu nhập nhầm)
 * - set hiện tại: ô nhập, viền xanh
 * - set chưa tập: chữ mờ, chỉ hiện mục tiêu
 * Bài xong → tự thu gọn 1 dòng; chỉ bài đang tập mở rộng (chạm tiêu đề để mở/đóng bất kỳ bài nào).
 */

// Cột bảng: Set | Lần trước | Kg | Reps/Giây | ✓
const ROW = "grid grid-cols-[2rem_minmax(0,1fr)_4.25rem_3.75rem_2.75rem] items-center gap-1.5";

function fmtShort(s: { weightKg: number | null; reps: number | null; durationSec: number | null }) {
  const kg = s.weightKg != null ? `${+s.weightKg.toFixed(2)}` : null;
  const amount = s.reps ?? (s.durationSec != null ? `${s.durationSec}s` : null);
  if (amount == null) return "—";
  return kg ? `${kg}×${amount}` : String(amount);
}

export function ExerciseLogCard({
  ex,
  sessionId,
  active,
  onLogged,
}: {
  ex: LoggerExercise;
  sessionId: string;
  active: boolean;
  onLogged: (setId: string, setNumber: number, at: number) => void;
}) {
  const cardio = ex.mode === "cardio";
  const target = cardio ? 1 : (ex.targetSets ?? 0);
  const done = target > 0 && ex.sets.length >= target;
  const started = ex.sets.length > 0;

  // null = tự động (mở khi đang tập); true/false = người dùng tự mở/đóng
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const open = manualOpen ?? active;

  const status = done ? (
    <Chip tone="success">✓ {cardio ? "Đã ghi" : `${ex.sets.length}/${target}`}</Chip>
  ) : active ? (
    <Chip tone="primary">Đang tập</Chip>
  ) : target > 0 && !cardio ? (
    <Chip>
      {ex.sets.length}/{target}
    </Chip>
  ) : null;

  return (
    <li
      id={`ex-${ex.slug}`}
      className={`scroll-mt-4 overflow-hidden rounded-lg border bg-white ${
        active && open ? "border-primary-400 ring-1 ring-primary-400" : done ? "border-success/40" : "border-gray-100"
      }`}
    >
      {/* Tiêu đề — chạm để mở/thu gọn */}
      <button
        type="button"
        onClick={() => setManualOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-gray-50">
          {ex.image && <Image src={ex.image} alt="" fill sizes="40px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-sm font-semibold ${done && !open ? "text-gray-600" : "text-gray-900"}`}>
            {ex.name}
          </span>
          <span className="block truncate text-xs text-gray-600">
            {/* Thu gọn: bài xong → tóm tắt các set; chưa tập → mục tiêu */}
            {!open && started
              ? cardio
                ? ex.sets.map(formatCardio).join(" | ")
                : ex.sets.map(fmtShort).join(" · ")
              : formatTarget(ex) || "Không đặt mục tiêu"}
          </span>
        </span>
        {status}
        <svg
          viewBox="0 0 24 24"
          className={`size-5 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <>
          {cardio ? (
            <CardioBody ex={ex} sessionId={sessionId} done={done} />
          ) : (
            <SetTable ex={ex} sessionId={sessionId} target={target} done={done} onLogged={onLogged} />
          )}
          <Link
            href={`/exercise/${ex.slug}`}
            className="flex min-h-11 items-center justify-center border-t border-gray-100 text-[13px] font-medium text-primary"
          >
            Xem hướng dẫn bài này
          </Link>
        </>
      )}
    </li>
  );
}

// ---------------------------------------------------------------------------

function SetTable({
  ex,
  sessionId,
  target,
  done,
  onLogged,
}: {
  ex: LoggerExercise;
  sessionId: string;
  target: number;
  done: boolean;
  onLogged: (setId: string, setNumber: number, at: number) => void;
}) {
  const hold = ex.mode === "hold";
  const logged = ex.sets;
  const [extra, setExtra] = useState(false); // "+ Thêm set" khi đã đủ mục tiêu
  const showInput = !done || extra;
  const currentNo = logged.length + 1;
  const rows = Math.max(target, logged.length + (showInput ? 1 : 0));

  const last = logged.at(-1);
  const prevFor = (n: number): PreviousSet | undefined => ex.previous[n - 1];
  const repsFromTarget = ex.targetReps?.match(/\d+/)?.[0] ?? "";

  // Điền sẵn: set vừa tập → cùng set lần trước → mục tiêu
  const [kg, setKg] = useState(() => String(last?.weightKg ?? prevFor(currentNo)?.weightKg ?? ""));
  const [reps, setReps] = useState(() => String(last?.reps ?? prevFor(currentNo)?.reps ?? repsFromTarget));
  const [secs, setSecs] = useState(() =>
    String(last?.durationSec ?? prevFor(currentNo)?.durationSec ?? ex.targetDurationSec ?? ""),
  );
  const [rpe, setRpe] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  function submit() {
    unlockAudio(); // trong thao tác người dùng → iOS cho phát tiếng bíp lúc hết giờ nghỉ
    setError(null);
    const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
    startTransition(async () => {
      const r = await logSet({
        sessionId,
        librarySlug: ex.slug,
        weightKg: num(kg),
        reps: hold ? null : num(reps),
        durationSec: hold ? num(secs) : null,
        rpe,
      });
      if (!r.ok) return setError(r.error);
      setRpe(null);
      setExtra(false);
      onLogged(r.setId, r.setNumber, Date.now());
    });
  }

  const cellInput =
    "min-h-11 w-full rounded-md border-2 border-primary-400 bg-white px-1 text-center text-base font-semibold text-gray-900 focus:border-primary focus:outline-none";

  return (
    <div className="border-t border-gray-100 px-3 pb-3 pt-2">
      {/* Đầu bảng */}
      <div className={`${ROW} pb-1 text-[11px] font-medium uppercase tracking-wide text-gray-500`}>
        <span className="text-center">Set</span>
        <span>Lần trước</span>
        <span className="text-center">Kg</span>
        <span className="text-center">{hold ? "Giây" : "Reps"}</span>
        <span className="text-center">✓</span>
      </div>

      <ol className="space-y-1">
        {Array.from({ length: rows }, (_, i) => {
          const n = i + 1;
          const s = logged[i];
          const prev = prevFor(n);
          const prevText = prev ? fmtShort(prev) : "—";

          // Set đã tập
          if (s) {
            const confirming = confirmDel === s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setConfirmDel(confirming ? null : s.id)}
                  aria-label={`Set ${n}: ${fmtShort(s)}${s.rpe ? `, RPE ${s.rpe}` : ""}${s.notes ? `, ghi chú: ${s.notes}` : ""}. Chạm để ghi chú hoặc xóa`}
                  className={`${ROW} min-h-11 w-full rounded-md bg-success-bg text-left`}
                >
                  <span className="text-center text-sm font-semibold text-success">{n}</span>
                  <span className="truncate text-xs text-gray-500">{prevText}</span>
                  <span className="text-center text-base font-semibold tabular-nums text-gray-900">
                    {s.weightKg != null ? +s.weightKg.toFixed(2) : "—"}
                  </span>
                  <span className="text-center text-base font-semibold tabular-nums text-gray-900">
                    {hold ? (s.durationSec ?? "—") : (s.reps ?? "—")}
                  </span>
                  <span className="flex justify-center">
                    <span className="flex size-7 items-center justify-center rounded-full bg-success text-white" aria-hidden>
                      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3}>
                        <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </span>
                </button>
                {/* Có ghi chú thì hiện luôn, không bắt chạm mới thấy */}
                {s.notes && !confirming && (
                  <p className="truncate px-2 py-1 text-xs text-gray-600">📝 {s.notes}</p>
                )}
                {confirming && (
                  <SetPanel
                    set={s}
                    n={n}
                    deleting={pending}
                    onDelete={() => startTransition(() => deleteSet(s.id))}
                    onClose={() => setConfirmDel(null)}
                  />
                )}
              </li>
            );
          }

          // Set hiện tại — ô nhập
          if (n === currentNo && showInput) {
            return (
              <li key="current" className="rounded-md bg-primary-0 py-1">
                <div className={ROW}>
                  <span className="text-center text-sm font-bold text-primary">{n}</span>
                  <span className="truncate text-xs text-gray-500">{prevText}</span>
                  <input
                    aria-label={`Kg set ${n}`}
                    value={kg}
                    onChange={(e) => setKg(e.target.value)}
                    inputMode="decimal"
                    autoComplete="off"
                    className={cellInput}
                  />
                  <input
                    aria-label={`${hold ? "Giây" : "Reps"} set ${n}`}
                    value={hold ? secs : reps}
                    onChange={(e) => (hold ? setSecs : setReps)(e.target.value)}
                    inputMode="numeric"
                    autoComplete="off"
                    className={cellInput}
                  />
                  <span className="flex justify-center">
                    <span className="size-7 rounded-full border-2 border-dashed border-primary-400" aria-hidden />
                  </span>
                </div>
              </li>
            );
          }

          // Set chưa tới — chỉ hiện mục tiêu, chữ mờ
          return (
            <li key={`todo-${n}`} className={`${ROW} min-h-11 text-gray-400`}>
              <span className="text-center text-sm">{n}</span>
              <span className="truncate text-xs">{prevText}</span>
              <span className="text-center text-sm">—</span>
              <span className="text-center text-sm">
                {hold ? (ex.targetDurationSec ? `${ex.targetDurationSec}s` : "—") : (ex.targetReps ?? "—")}
              </span>
              <span className="flex justify-center">
                <span className="size-7 rounded-full border-2 border-gray-200" aria-hidden />
              </span>
            </li>
          );
        })}
      </ol>

      {showInput ? (
        <div className="mt-3 space-y-2">
          {!hold && (
            <div className="flex items-center gap-1.5" role="radiogroup" aria-label={`RPE set ${currentNo} (tùy chọn)`}>
              <span className="w-16 shrink-0 text-[11px] font-medium text-gray-600">RPE (tùy chọn)</span>
              {[6, 7, 8, 9, 10].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={rpe === v}
                  onClick={() => setRpe(rpe === v ? null : v)}
                  className={`min-h-11 flex-1 rounded-md border text-sm font-medium ${
                    rpe === v ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          )}
          {error && <p className="text-[13px] text-danger">{error}</p>}
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="min-h-12 w-full rounded-md bg-primary text-sm font-semibold text-white active:bg-primary-600 disabled:opacity-60"
          >
            {pending ? "Đang lưu…" : `✓ Xong set ${currentNo}`}
          </button>
          {extra && (
            <button
              type="button"
              onClick={() => setExtra(false)}
              className="min-h-11 w-full text-sm font-medium text-gray-600"
            >
              Không thêm nữa
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExtra(true)}
          className="mt-3 min-h-11 w-full rounded-md border border-dashed border-gray-300 text-sm font-medium text-gray-700"
        >
          + Thêm set {currentNo}
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Bảng hiện ra khi chạm vào một set đã ghi: xem RPE, viết ghi chú, hoặc xoá set. */
function SetPanel({
  set,
  n,
  deleting,
  onDelete,
  onClose,
}: {
  set: LoggedSet;
  n: number;
  deleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState(set.notes ?? "");
  const [saving, startSave] = useTransition();
  const id = useId();

  function done() {
    const value = note.trim();
    if (value === (set.notes ?? "")) return onClose();
    startSave(async () => {
      await updateSetNote(set.id, value);
      onClose();
    });
  }

  return (
    <div className="space-y-2 rounded-md bg-gray-50 p-2">
      {set.rpe != null && <p className="text-xs text-gray-500">RPE {set.rpe}</p>}
      <label htmlFor={id} className="sr-only">
        Ghi chú cho set {n}
      </label>
      <textarea
        id={id}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={300}
        placeholder="Ghi chú cho set này (tùy chọn)"
        className="w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-base text-gray-900 focus:border-primary-400 focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={deleting || saving}
          onClick={onDelete}
          className="min-h-11 rounded-md border border-gray-200 bg-white px-3 text-sm font-medium text-danger disabled:opacity-60"
        >
          Xóa set {n}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={done}
          className="min-h-11 flex-1 rounded-md bg-primary text-sm font-medium text-white disabled:bg-primary-200"
        >
          {saving ? "Đang lưu…" : "Xong"}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function CardioBody({ ex, sessionId, done }: { ex: LoggerExercise; sessionId: string; done: boolean }) {
  const [pending, startTransition] = useTransition();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const last = ex.sets.at(-1);

  return (
    <div className="border-t border-gray-100">
      {ex.previous.length > 0 && (
        <p className="px-3 pt-2 text-xs text-gray-500">Lần trước: {ex.previous.map(formatCardio).join(" | ")}</p>
      )}
      {ex.sets.length > 0 && (
        <ul className="space-y-1 px-3 pt-2">
          {ex.sets.map((s) => (
            <li key={s.id} className="flex min-h-11 items-center gap-2 rounded-md bg-success-bg px-2 text-sm">
              <span className="w-12 shrink-0 font-semibold text-success">Lần {s.setNumber}</span>
              <span className="flex-1 font-medium text-gray-900">{formatCardio(s)}</span>
              {confirmDel === s.id ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => startTransition(() => deleteSet(s.id))}
                  className="min-h-11 px-2 text-xs font-medium text-danger"
                >
                  Xóa?
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`Xóa lần ${s.setNumber}`}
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
      <div className="pt-2">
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
      </div>
    </div>
  );
}
