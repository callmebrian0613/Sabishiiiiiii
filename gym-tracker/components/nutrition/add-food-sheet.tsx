"use client";

import { useCallback, useState } from "react";
import type { FoodOption } from "@/components/nutrition/food-pick-row";
import { FoodPicker } from "@/components/nutrition/food-picker";
import { PhotoEstimate } from "@/components/nutrition/photo-estimate";
import { Sheet } from "@/components/nutrition/sheet";

/**
 * Nút "+ Thêm món" của một bữa, kèm bottom sheet của nó.
 *
 * Trạng thái mở/đóng nằm ở đây chứ không ở URL. Trước đây nó là "?add=SLOT",
 * nên bấm mở hay bấm X đều là một lượt đi về server kèm 5 câu truy vấn sang
 * Supabase — chờ cả giây cho một thao tác đáng ra phải tức thì.
 *
 * Danh sách món được server gửi sẵn cùng trang, nên mở sheet không cần mạng.
 * Ghi món xong thì Server Action đã `revalidatePath`, trang tự cập nhật —
 * ở đây chỉ việc đóng sheet lại.
 */
export function AddFoodSheet({
  date,
  slot,
  slotLabel,
  foods,
  aiOn,
}: {
  date: string;
  slot: string;
  slotLabel: string;
  foods: FoodOption[];
  aiOn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex min-h-11 items-center text-[14px] font-medium text-primary"
      >
        + Thêm món
      </button>

      {open && (
        <Sheet title={`Thêm vào ${slotLabel.toLowerCase()}`} onClose={close}>
          {/* Chụp ảnh để AI ước tính (AC-16). Chưa cấu hình API key thì ẩn hẳn. */}
          {aiOn && (
            <div className="mb-3 border-b border-gray-100 pb-3">
              <PhotoEstimate date={date} slot={slot} onDone={close} />
            </div>
          )}

          <FoodPicker foods={foods} date={date} slot={slot} onDone={close} />
        </Sheet>
      )}
    </>
  );
}
