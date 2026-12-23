"use client";

import { useActionState, useState } from "react";
import { deleteFoodLog, updateFoodLogQuantity, type NutritionState } from "@/app/actions/nutrition";
import type { LoggedFood } from "@/lib/nutrition";

const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

/**
 * Một món đã ghi. Bấm vào mở bảng sửa số phần ăn / xóa — cùng kiểu với bảng sửa set
 * ở màn hình tập, để không phải học thêm thao tác mới.
 */
export function LoggedRow({ item }: { item: LoggedFood }) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [qtyState, saveQty, savingQty] = useActionState(async (prev: NutritionState, fd: FormData) => {
    const res = await updateFoodLogQuantity(prev, fd);
    if (res?.ok) setOpen(false);
    return res;
  }, null);
  const [delState, remove, removing] = useActionState(deleteFoodLog, null);

  const totalKcal = Math.round(item.kcal * item.quantity);

  return (
    <li className="border-b border-gray-100 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] text-gray-900">
            {item.source === "AI" && (
              <span
                title="AI ước tính từ ảnh — số liệu chỉ là phỏng đoán"
                className="mr-1.5 rounded px-1 py-0.5 align-middle text-[10px] font-semibold text-warning ring-1 ring-warning/30"
              >
                AI
              </span>
            )}
            {item.name}
            {item.quantity !== 1 && <span className="text-gray-600"> × {n1(item.quantity)}</span>}
          </span>
        </span>
        <span className="shrink-0 text-[15px] font-medium tabular-nums text-gray-900">
          {totalKcal.toLocaleString("vi-VN")}
        </span>
      </button>

      {open && (
        <div className="space-y-2 pb-3">
          <form action={saveQty} className="flex items-end gap-2">
            <input type="hidden" name="id" value={item.id} />
            <label className="flex-1">
              <span className="mb-1 block text-[13px] font-medium text-gray-700">Số phần ăn</span>
              <input
                name="quantity"
                type="text"
                inputMode="decimal"
                defaultValue={n1(item.quantity)}
                className="min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900"
              />
            </label>
            <button
              type="submit"
              disabled={savingQty}
              className="min-h-11 shrink-0 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
            >
              Lưu
            </button>
          </form>

          {confirmDelete ? (
            <form action={remove} className="flex items-center gap-2">
              <input type="hidden" name="id" value={item.id} />
              <button
                type="submit"
                disabled={removing}
                className="min-h-11 flex-1 rounded-lg bg-danger px-4 text-[15px] font-semibold text-white disabled:opacity-60"
              >
                {removing ? "Đang xóa…" : "Xóa thật"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-11 rounded-lg border border-gray-200 px-4 text-[15px] font-medium text-gray-700"
              >
                Thôi
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-11 text-[13px] font-medium text-danger"
            >
              Xóa món này
            </button>
          )}

          {(qtyState?.error || delState?.error) && (
            <p className="text-[13px] text-danger">{qtyState?.error ?? delState?.error}</p>
          )}
        </div>
      )}
    </li>
  );
}
