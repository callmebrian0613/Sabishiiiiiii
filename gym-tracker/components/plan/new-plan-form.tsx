"use client";

import { useActionState } from "react";
import { createCustomPlan } from "@/app/actions/plan";
import { WEEKDAY_SHORT } from "@/lib/labels";

export function NewPlanForm({ hasActivePlan }: { hasActivePlan: boolean }) {
  const [state, action, pending] = useActionState(createCustomPlan, null);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="new-plan-name" className="mb-1.5 block text-[13px] font-medium text-gray-700">
          Tên plan
        </label>
        <input
          id="new-plan-name"
          name="name"
          defaultValue="Plan của tôi"
          maxLength={60}
          required
          className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
        />
      </div>

      <fieldset>
        <legend className="mb-1.5 text-[13px] font-medium text-gray-700">Ngày tập trong tuần</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_SHORT.map((d, i) => (
            <label key={d} className="cursor-pointer">
              <input
                type="checkbox"
                name="days"
                value={i + 1}
                defaultChecked={[1, 3, 5].includes(i + 1)}
                className="peer sr-only"
              />
              <span className="flex min-h-12 items-center justify-center rounded-md border border-gray-200 bg-white text-sm font-medium text-gray-700 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary-400">
                {d}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-gray-600">Ngày không chọn là ngày nghỉ. Thêm bài cho từng ngày ở bước sau.</p>
      </fieldset>

      {state?.error && <p className="rounded-md bg-danger-bg px-3 py-2 text-sm text-danger">{state.error}</p>}
      {hasActivePlan && <p className="text-[13px] text-gray-600">Plan mới sẽ thay cho plan bạn đang dùng.</p>}

      <button
        disabled={pending}
        className="min-h-12 w-full rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600 disabled:bg-primary-200"
      >
        {pending ? "Đang tạo…" : "Tạo plan và thêm bài"}
      </button>
    </form>
  );
}
