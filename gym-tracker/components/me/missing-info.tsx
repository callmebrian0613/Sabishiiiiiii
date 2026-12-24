import Link from "next/link";

/**
 * Nhắc bổ sung thông tin còn thiếu để app ước tính được calo cần nạp.
 *
 * Dùng chung ở tab "Tôi" và tab "Ăn uống". Trước đây trang Ăn uống viết cứng
 * "Điền hồ sơ (giới tính, năm sinh, chiều cao) và ghi cân nặng" — nên người đã
 * điền xong hồ sơ vẫn bị bảo đi điền lại thứ mình vừa điền. Chỉ nêu đúng thứ
 * đang thiếu, và nút dẫn thẳng tới chỗ nhập thứ đó.
 *
 * `missing` lấy từ `missingForBmr()` trong lib/energy.ts.
 */
export function MissingInfo({ missing, today }: { missing: string[]; today: string }) {
  if (missing.length === 0) return null;

  // Chỉ thiếu cân nặng → mở thẳng ô ghi cân, không bắt đi vòng qua trang hồ sơ
  const onlyWeight = missing.length === 1 && missing[0] === "cân nặng";

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[13px] text-gray-700">
        Thêm <b>{missing.join(", ")}</b> để app gợi ý nên ăn bao nhiêu mỗi ngày.
      </p>
      <Link
        href={onlyWeight ? `/me?log=${today}` : "/me/profile"}
        scroll={false}
        className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground"
      >
        {onlyWeight ? "Ghi cân" : "Điền hồ sơ"}
      </Link>
    </div>
  );
}
