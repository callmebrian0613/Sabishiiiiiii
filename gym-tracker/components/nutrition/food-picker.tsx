"use client";

import { useMemo, useState } from "react";
import { FoodPickRow, type FoodOption } from "@/components/nutrition/food-pick-row";
import { matchesFood } from "@/lib/nutrition-match";

/** Hiện tối đa ngần này dòng; gõ thêm chữ để thu hẹp. Danh sách dài quá thì khó bấm trúng. */
const VISIBLE = 40;

/**
 * Chọn món từ thư viện.
 *
 * Toàn bộ danh sách được server gửi xuống MỘT LẦN khi mở bottom sheet, rồi lọc
 * ngay trong trình duyệt. Trước đây đây là một form `method="get"`, nên mỗi lần
 * bấm Tìm là nạp lại cả trang — chờ cả giây và bottom sheet nháy một cái.
 * Thư viện chỉ cỡ trăm món nên lọc tại chỗ là tức thì và không cần mạng.
 */
export function FoodPicker({
  foods,
  date,
  slot,
  backTo,
}: {
  foods: FoodOption[];
  date: string;
  slot: string;
  backTo: string;
}) {
  const [q, setQ] = useState("");

  const hits = useMemo(() => foods.filter((f) => matchesFood(f, q)), [foods, q]);
  const shown = hits.slice(0, VISIBLE);

  return (
    <div>
      {/* Dính lại khi cuộn: cuộn xuống xem món mà ô tìm trôi mất thì phải cuộn ngược lên mới sửa được từ khóa */}
      <div className="sticky top-0 z-10 -mx-4 bg-white px-4 pb-2 pt-1">
        <label className="block">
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
        <p className="mt-2 text-[13px] text-gray-600">
          {q ? `${hits.length} món khớp` : "Món chú hay ghi gần đây lên trước. Gõ không dấu cũng tìm được."}
        </p>
      </div>

      {shown.length > 0 ? (
        <ul className="mb-3">
          {shown.map((f) => (
            <FoodPickRow key={f.id} food={f} date={date} slot={slot} backTo={backTo} />
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-[14px] text-gray-600">
          Không có món nào khớp “{q}”. Chú tự nhập bên dưới nhé.
        </p>
      )}

      {hits.length > VISIBLE && (
        <p className="mb-3 text-[12px] text-gray-500">
          Còn {hits.length - VISIBLE} món nữa — gõ thêm chữ để thu hẹp.
        </p>
      )}
    </div>
  );
}
