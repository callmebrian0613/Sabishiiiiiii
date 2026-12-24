"use client";

import { useMemo, useState } from "react";
import { FoodPickRow, type FoodOption } from "@/components/nutrition/food-pick-row";
import { QuickAddForm } from "@/components/nutrition/quick-add-form";
import { matchesFood } from "@/lib/nutrition-match";

/** Hiện tối đa ngần này dòng; gõ thêm chữ để thu hẹp. Danh sách dài quá thì khó bấm trúng. */
const VISIBLE = 40;

/**
 * Chọn món từ thư viện, hoặc tự nhập nếu không có.
 *
 * Toàn bộ danh sách được server gửi xuống MỘT LẦN khi mở bottom sheet, rồi lọc
 * ngay trong trình duyệt — trước đây đây là form `method="get"` nên mỗi lần tìm
 * là nạp lại cả trang.
 *
 * Form tự nhập do component này đóng/mở, không tự quản lý bên trong nó: nút mở
 * phải nằm ngay chỗ báo "không tìm thấy", và phải điền sẵn từ khóa vừa gõ.
 */
export function FoodPicker({
  foods,
  date,
  slot,
  onDone,
}: {
  foods: FoodOption[];
  date: string;
  slot: string;
  /** Ghi xong một món thì đóng sheet lại */
  onDone: () => void;
}) {
  const [q, setQ] = useState("");
  const [manual, setManual] = useState<{ open: boolean; name: string }>({ open: false, name: "" });

  const hits = useMemo(() => foods.filter((f) => matchesFood(f, q)), [foods, q]);
  const shown = hits.slice(0, VISIBLE);

  /** Mở form tự nhập, mang theo đúng từ khóa đang gõ để khỏi phải gõ lại. */
  const openManual = () => setManual({ open: true, name: q.trim() });
  const closeManual = () => setManual({ open: false, name: "" });

  if (manual.open) {
    return (
      <div className="space-y-3">
        <p className="text-[13px] text-gray-600">Tự nhập món</p>
        <QuickAddForm date={date} slot={slot} defaultName={manual.name} onCancel={closeManual} onDone={onDone} />
      </div>
    );
  }

  return (
    <div>
      {/* Dính lại khi cuộn: cuộn xuống xem món mà ô tìm trôi mất thì phải cuộn ngược lên mới sửa được từ khóa */}
      <div className="sticky top-0 z-10 -mx-4 bg-white px-4 pb-2 pt-1">
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Tìm món</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm món: pho, com tam, uc ga…"
              autoComplete="off"
              className="min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900"
            />
          </label>
          {/* Luôn thấy được, không phải cuộn hết danh sách mới tìm ra */}
          <button
            type="button"
            onClick={openManual}
            className="min-h-11 shrink-0 rounded-lg border border-dashed border-gray-300 px-3 text-[14px] font-medium text-gray-700"
          >
            Tự nhập
          </button>
        </div>
        <p className="mt-2 text-[13px] text-gray-600">
          {q ? `${hits.length} món khớp` : "Món chú hay ghi gần đây lên trước. Gõ không dấu cũng tìm được."}
        </p>
      </div>

      {shown.length > 0 ? (
        <>
          <ul>
            {shown.map((f) => (
              <FoodPickRow key={f.id} food={f} date={date} slot={slot} onDone={onDone} />
            ))}
          </ul>
          {hits.length > VISIBLE && (
            <p className="pt-2 text-[12px] text-gray-500">
              Còn {hits.length - VISIBLE} món nữa — gõ thêm chữ để thu hẹp.
            </p>
          )}
        </>
      ) : (
        // Không có kết quả: đưa lối thoát ngay tại chỗ, mang theo tên vừa gõ
        <div className="space-y-3 pt-2">
          <p className="text-[14px] text-gray-700">
            Không có món nào khớp <b>“{q}”</b>.
          </p>
          <button
            type="button"
            onClick={openManual}
            className="min-h-11 w-full rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground"
          >
            Tự nhập “{q.trim().slice(0, 28)}”
          </button>
        </div>
      )}
    </div>
  );
}
