"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteTarget } from "@/app/actions/target";
import { Chip } from "@/components/chip";
import { TARGET_LABEL, TARGET_UNIT, type TargetProgress } from "@/lib/targets";
import type { TargetKind } from "@prisma/client";

export type TargetView = {
  id: string;
  kind: TargetKind;
  value: number;
  startValue: number | null;
  current: number | null;
  deadline: string | null; // "d/m"
  exercise: { slug: string; name: string } | null;
  progress: TargetProgress;
};

const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

export function TargetList({ targets }: { targets: TargetView[] }) {
  return (
    <ul className="space-y-2">
      {targets.map((t) => (
        <TargetCard key={t.id} t={t} />
      ))}
    </ul>
  );
}

function TargetCard({ t }: { t: TargetView }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  const p = t.progress;
  const unit = TARGET_UNIT[t.kind];
  const title = t.exercise ? t.exercise.name : TARGET_LABEL[t.kind];

  const tone = p.achieved ? "bg-success" : p.behind ? "bg-warning" : "bg-primary";

  return (
    <li className={`space-y-2 rounded-lg border bg-white p-3 ${p.achieved ? "border-success/40" : "border-gray-100"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">
            {title}
            {t.exercise && <span className="ml-1 font-normal text-gray-500">· mức tạ</span>}
          </p>
          <p className="text-[13px] text-gray-600">
            {t.current != null ? `${n1(t.current)} / ${n1(t.value)} ${unit}` : `đích ${n1(t.value)} ${unit}`}
            {p.daysLeft != null && (
              <span className={p.daysLeft < 0 ? "text-warning" : ""}>
                {" · "}
                {p.daysLeft < 0 ? `quá hạn ${-p.daysLeft} ngày` : `còn ${p.daysLeft} ngày`}
              </span>
            )}
          </p>
        </div>
        {p.achieved ? (
          <Chip tone="success">✓ Đạt</Chip>
        ) : p.behind ? (
          <Chip tone="warning">Chậm</Chip>
        ) : null}
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-gray-100"
        role="meter"
        aria-label={`Tiến độ ${title}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(p.ratio * 100)}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(2, p.ratio * 100)}%` }} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] text-gray-700">
          {Math.round(p.ratio * 100)}% · {p.remainingText}
        </p>
        <div className="flex items-center gap-1">
          {t.exercise && (
            <Link href={`/progress/${t.exercise.slug}`} className="inline-flex min-h-9 items-center px-2 text-[13px] font-medium text-primary">
              Xem
            </Link>
          )}
          {confirm ? (
            <>
              <button
                type="button"
                onClick={() => setConfirm(false)}
                className="inline-flex min-h-9 items-center px-2 text-[13px] font-medium text-gray-700"
              >
                Giữ
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => deleteTarget(t.id))}
                className="inline-flex min-h-9 items-center rounded-md bg-danger px-2 text-[13px] font-medium text-white"
              >
                Xoá
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              aria-label={`Xoá mục tiêu ${title}`}
              className="inline-flex size-9 items-center justify-center text-gray-400"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
