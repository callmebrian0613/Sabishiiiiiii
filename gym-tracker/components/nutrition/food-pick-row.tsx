"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { logFood, type NutritionState } from "@/app/actions/nutrition";

export type FoodOption = {
  id: string;
  name: string;
  /** Tên tiếng Anh của món seed (vd "Chicken breast") — tìm bằng tên Anh cũng ra */
  nameEn?: string | null;
  servingLabel: string;
  kcal: number;
  proteinG: number | null;
  source: string;
};

/**
 * Một món trong kết quả tìm kiếm. Bấm vào mở ô nhập số phần ăn ngay tại chỗ
 * (mặc định 1) rồi "Ghi" — không phải nhảy sang màn hình khác.
 */
export function FoodPickRow({ food, date, slot, backTo }: { food: FoodOption; date: string; slot: string; backTo: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: NutritionState, fd: FormData) => {
    const res = await logFood(prev, fd);
    if (res?.ok) router.replace(backTo, { scroll: false });
    return res;
  }, null);

  const kcalText = Math.round(food.kcal).toLocaleString("vi-VN");

  return (
    <li className="border-b border-gray-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium text-gray-900">{food.name}</span>
          <span className="block text-[13px] text-gray-600">
            {food.servingLabel} · {kcalText} kcal
            {food.proteinG != null && ` · ${Math.round(food.proteinG)}g đạm`}
          </span>
        </span>
        <span className="shrink-0 text-[13px] font-medium text-primary">{open ? "Đóng" : "Chọn"}</span>
      </button>

      {open && (
        <form action={action} className="flex items-end gap-2 pb-3">
          <input type="hidden" name="foodId" value={food.id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="slot" value={slot} />
          <label className="flex-1">
            <span className="mb-1 block text-[13px] font-medium text-gray-700">Số phần ăn</span>
            <input
              name="quantity"
              type="text"
              inputMode="decimal"
              defaultValue="1"
              autoFocus
              className="min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 shrink-0 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
          >
            {pending ? "Đang ghi…" : "Ghi"}
          </button>
        </form>
      )}
      {state?.error && <p className="pb-2 text-[13px] text-danger">{state.error}</p>}
    </li>
  );
}
