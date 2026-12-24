"use client";

import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { quickAddFood, type NutritionState } from "@/app/actions/nutrition";

const FIELD = "min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900";
const LABEL = "mb-1 block text-[13px] font-medium text-gray-700";

/**
 * Ghi nhanh món không có trong thư viện. Chỉ bắt buộc tên + calo; đạm/tinh bột/béo tuỳ chọn.
 *
 * Việc đóng/mở do `FoodPicker` quản lý, không giữ trong này — vì nút mở phải xuất hiện
 * ngay tại chỗ báo "không tìm thấy món", và phải điền sẵn từ khóa người dùng vừa gõ.
 */
export function QuickAddForm({
  date,
  slot,
  backTo,
  defaultName = "",
  onCancel,
}: {
  date: string;
  slot: string;
  backTo: string;
  /** Điền sẵn tên món — thường là từ khóa vừa tìm không ra */
  defaultName?: string;
  onCancel: () => void;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (prev: NutritionState, fd: FormData) => {
    const res = await quickAddFood(prev, fd);
    if (res?.ok) router.replace(backTo, { scroll: false });
    return res;
  }, null);

  return (
    <form action={action} className="space-y-3 rounded-lg border border-gray-200 p-3">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="slot" value={slot} />

      <label className="block">
        <span className={LABEL}>Tên món</span>
        <input
          name="name"
          type="text"
          defaultValue={defaultName}
          autoFocus
          required
          className={FIELD}
          placeholder="Cơm gà xối mỡ"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={LABEL}>Khẩu phần</span>
          <input name="servingLabel" type="text" defaultValue="1 phần" className={FIELD} />
        </label>
        <label className="block">
          <span className={LABEL}>Số phần ăn</span>
          <input name="quantity" type="text" inputMode="decimal" defaultValue="1" className={FIELD} />
        </label>
      </div>

      <label className="block">
        <span className={LABEL}>Calo mỗi phần</span>
        <input name="kcal" type="text" inputMode="numeric" required className={FIELD} placeholder="600" />
      </label>

      <fieldset>
        <legend className="mb-1 text-[13px] font-medium text-gray-700">
          Mỗi phần có bao nhiêu gam — không biết thì bỏ trống
        </legend>
        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Đạm</span>
            <input name="proteinG" type="text" inputMode="decimal" className={FIELD} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Tinh bột</span>
            <input name="carbG" type="text" inputMode="decimal" className={FIELD} />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] text-gray-600">Béo</span>
            <input name="fatG" type="text" inputMode="decimal" className={FIELD} />
          </label>
        </div>
      </fieldset>

      <label className="flex min-h-11 items-center gap-2">
        <input name="saveToLibrary" type="checkbox" defaultChecked className="size-5 rounded border-gray-300" />
        <span className="text-[14px] text-gray-700">Lưu vào thư viện để lần sau bấm nhanh</span>
      </label>

      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 flex-1 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
        >
          {pending ? "Đang ghi…" : "Ghi món"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-lg border border-gray-200 px-4 text-[15px] font-medium text-gray-700"
        >
          Thôi
        </button>
      </div>
    </form>
  );
}
