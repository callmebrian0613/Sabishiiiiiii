"use client";

import type { ExerciseKind } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useState, useTransition } from "react";
import { moveExercise, removeExercise, updateExercise, type FormState } from "@/app/actions/plan";
import { formatTarget } from "@/lib/format";
import { displayName } from "@/lib/labels";

export type PlanExerciseItem = {
  id: string;
  targetSets: number | null;
  targetReps: string | null;
  targetDurationSec: number | null;
  targetDistanceM: number | null;
  targetRestSec: number | null;
  library: { slug: string; name: string; nameVi: string | null; kind: ExerciseKind; image: string | null };
};

const INPUT =
  "min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none";

export function ExerciseRow({ item, isFirst, isLast }: { item: PlanExerciseItem; isFirst: boolean; isLast: boolean }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, startTransition] = useTransition();
  const name = displayName(item.library);
  const summary = formatTarget(item);

  return (
    <li className={`bg-white ${busy ? "opacity-60" : ""}`}>
      <div className="flex items-center gap-3 px-4 py-2">
        <Link href={`/exercise/${item.library.slug}`} className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
          {item.library.image && <Image src={item.library.image} alt="" fill sizes="48px" className="object-cover" />}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900">{name}</p>
          <p className="text-xs text-gray-600">{summary || "Chưa đặt mục tiêu"}</p>
        </div>
        <div className="flex shrink-0">
          <IconButton
            label={`Chuyển ${name} lên`}
            disabled={isFirst || busy}
            onClick={() => startTransition(() => moveExercise(item.id, "up"))}
            d="M6 15l6-6 6 6"
          />
          <IconButton
            label={`Chuyển ${name} xuống`}
            disabled={isLast || busy}
            onClick={() => startTransition(() => moveExercise(item.id, "down"))}
            d="M6 9l6 6 6-6"
          />
        </div>
      </div>

      <div className="flex gap-2 px-4 pb-3">
        <button
          type="button"
          onClick={() => setEditing((e) => !e)}
          aria-expanded={editing}
          className="min-h-11 flex-1 rounded-md border border-primary text-sm font-medium text-primary"
        >
          {editing ? "Đóng" : "Sửa mục tiêu"}
        </button>
        {confirmDelete ? (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-11 rounded-md border border-gray-200 px-3 text-sm font-medium text-gray-700"
            >
              Không
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => startTransition(() => removeExercise(item.id))}
              className="min-h-11 rounded-md bg-danger px-3 text-sm font-medium text-white"
            >
              Xóa bài
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-11 rounded-md border border-gray-200 px-4 text-sm font-medium text-danger"
          >
            Xóa
          </button>
        )}
      </div>

      {editing && <TargetForm item={item} onSaved={() => setEditing(false)} />}
    </li>
  );
}

function TargetForm({ item, onSaved }: { item: PlanExerciseItem; onSaved: () => void }) {
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const r = await updateExercise(prev, fd);
    if (r?.ok) onSaved();
    return r;
  }, null);
  const cardio = item.library.kind === "CARDIO";

  return (
    <form action={action} className="space-y-3 border-t border-gray-100 bg-gray-50 px-4 py-3">
      <input type="hidden" name="id" value={item.id} />
      <div className="grid grid-cols-2 gap-3">
        {cardio ? (
          <>
            <Field label="Thời gian (phút)" name="durationMin" inputMode="numeric"
              defaultValue={item.targetDurationSec ? Math.round(item.targetDurationSec / 60) : ""} />
            <Field label="Quãng đường (km)" name="distanceKm" inputMode="decimal"
              defaultValue={item.targetDistanceM ? +(item.targetDistanceM / 1000).toFixed(1) : ""} />
          </>
        ) : (
          <>
            <Field label="Số set" name="sets" inputMode="numeric" defaultValue={item.targetSets ?? ""} />
            <Field label="Reps" name="reps" inputMode="text" defaultValue={item.targetReps ?? ""} hint="vd 8-12, max" />
            <Field label="Giữ (giây)" name="durationSec" inputMode="numeric" defaultValue={item.targetDurationSec ?? ""}
              hint="cho plank, giãn cơ" />
            <Field label="Nghỉ (giây)" name="restSec" inputMode="numeric" defaultValue={item.targetRestSec ?? ""} />
          </>
        )}
      </div>
      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}
      <button
        disabled={pending}
        className="min-h-11 w-full rounded-md bg-primary text-sm font-medium text-white disabled:bg-primary-200"
      >
        {pending ? "Đang lưu…" : "Lưu"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  inputMode,
  hint,
}: {
  label: string;
  name: string;
  defaultValue: string | number;
  inputMode: "numeric" | "decimal" | "text";
  hint?: string;
}) {
  const id = useId(); // nhiều form có thể mở cùng lúc → id phải duy nhất
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-gray-700">
        {label}
      </label>
      <input id={id} name={name} defaultValue={defaultValue} inputMode={inputMode} className={INPUT} autoComplete="off" />
      {hint && <p className="mt-1 text-[11px] text-gray-500">{hint}</p>}
    </div>
  );
}

function IconButton({ label, d, disabled, onClick }: { label: string; d: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-md text-gray-600 disabled:text-gray-300"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d={d} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
