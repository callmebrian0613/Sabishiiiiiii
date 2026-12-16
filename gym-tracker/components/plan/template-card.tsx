"use client";

import { useTransition } from "react";
import { choosePlan } from "@/app/actions/plan";
import { Chip } from "@/components/chip";
import { EQUIPMENT_ACCESS_LABEL, GOAL_LABEL, LEVEL_LABEL } from "@/lib/labels";
import type { PlanSummary } from "@/lib/templates";

const WEEKDAY = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

/** Thẻ plan template: mô tả, lịch tuần, lý do gợi ý, nút "Dùng plan này". */
export function TemplateCard({
  plan,
  badge,
  isCurrent = false,
}: {
  plan: PlanSummary;
  badge?: string;
  isCurrent?: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <article className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
      <header className="space-y-1.5">
        {(badge || isCurrent) && (
          <div className="flex gap-1.5">
            {isCurrent && <Chip tone="primary">Đang dùng</Chip>}
            {badge && <Chip tone="success">{badge}</Chip>}
          </div>
        )}
        <h3 className="text-sm font-semibold text-gray-900">{plan.name}</h3>
        <p className="text-[13px] leading-relaxed text-gray-700">{plan.description}</p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        <Chip tone="primary">{plan.daysPerWeek} buổi/tuần</Chip>
        <Chip>{plan.sessionMinutes} phút/buổi</Chip>
        <Chip>{LEVEL_LABEL[plan.level]}</Chip>
        <Chip>{GOAL_LABEL[plan.goal]}</Chip>
        <Chip>{EQUIPMENT_ACCESS_LABEL[plan.equipmentAccess]}</Chip>
      </div>

      <ol className="grid grid-cols-7 gap-1" aria-label="Lịch tuần">
        {plan.days.map((d) => (
          <li
            key={d.dayOfWeek}
            title={d.label ?? undefined}
            className={`flex flex-col items-center rounded-md px-0.5 py-1.5 ${
              d.restDay ? "bg-gray-50 text-gray-400" : "bg-primary-50 text-primary"
            }`}
          >
            <span className="text-[11px] font-semibold">{WEEKDAY[d.dayOfWeek - 1]}</span>
            <span className="text-[10px]">{d.restDay ? "Nghỉ" : `${d.exerciseCount} bài`}</span>
          </li>
        ))}
      </ol>

      {plan.reasons.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Lý do gợi ý">
          {plan.reasons.map((r) => (
            <li key={r}>
              <Chip tone="success">✓ {r}</Chip>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => startTransition(() => choosePlan(plan.slug))} // action tự redirect về Home
        disabled={pending || isCurrent}
        className="min-h-12 w-full rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600 disabled:bg-primary-200"
      >
        {isCurrent ? "Đang dùng plan này" : pending ? "Đang tạo plan…" : "Dùng plan này"}
      </button>
    </article>
  );
}
