"use client";

import { useActionState } from "react";
import { saveWater, type NutritionState } from "@/app/actions/nutrition";

/** Mốc tham khảo phổ biến: khoảng 2 lít/ngày. Không phải lời khuyên y tế. */
const GOAL_ML = 2000;
const STEPS = [200, 330, 500];

export function WaterCard({ date, waterMl }: { date: string; waterMl: number | null }) {
  const [state, action, pending] = useActionState(saveWater, null as NutritionState);
  const current = waterMl ?? 0;
  const pct = Math.min(100, Math.round((current / GOAL_ML) * 100));

  return (
    <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">Nước uống</h2>
        <span className="text-[13px] text-gray-600">
          {current.toLocaleString("vi-VN")} / {GOAL_ML.toLocaleString("vi-VN")} ml
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`Đã uống ${pct}% mục tiêu`}>
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {STEPS.map((ml) => (
          <form key={ml} action={action}>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="waterMl" value={Math.min(10000, current + ml)} />
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 rounded-lg border border-gray-200 px-4 text-[14px] font-medium text-gray-700 disabled:opacity-60"
            >
              +{ml} ml
            </button>
          </form>
        ))}
        {current > 0 && (
          <form action={action}>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="waterMl" value="" />
            <button
              type="submit"
              disabled={pending}
              className="min-h-11 px-3 text-[13px] font-medium text-gray-600 disabled:opacity-60"
            >
              Xóa
            </button>
          </form>
        )}
      </div>
      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}
    </section>
  );
}
