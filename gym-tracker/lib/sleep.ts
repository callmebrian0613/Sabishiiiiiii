// Giấc ngủ (AC-20) — hàm thuần, không đụng DB.

export const QUALITY_LABEL: Record<number, string> = {
  1: "Rất tệ",
  2: "Tệ",
  3: "Tạm",
  4: "Ngon",
  5: "Rất ngon",
};

/** "23:30" → số phút từ nửa đêm. Sai định dạng → null. */
export function parseTime(v: string | null | undefined): number | null {
  const m = String(v ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Số phút ngủ từ giờ đi ngủ tới giờ dậy.
 * Đi ngủ 23:30 dậy 06:15 là vắt qua nửa đêm → cộng thêm 24 giờ.
 * Dậy đúng bằng giờ ngủ thì coi là 0, không phải 24 giờ.
 */
export function sleepMinutes(bed: string | null | undefined, wake: string | null | undefined): number | null {
  const b = parseTime(bed);
  const w = parseTime(wake);
  if (b == null || w == null) return null;
  const diff = w - b;
  return diff >= 0 ? diff : diff + 24 * 60;
}

/** 405 → "6h45" */
export function formatSleep(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

/**
 * Nhận xét ngắn về thời lượng ngủ. Mốc tham khảo cho người lớn: 7–9 tiếng.
 * Chỉ là gợi ý chung, không phải lời khuyên y tế cho từng người.
 */
export function sleepVerdict(minutes: number): { text: string; tone: "success" | "warning" | "neutral" } {
  if (minutes < 360) return { text: "ngủ ít", tone: "warning" };
  if (minutes < 420) return { text: "hơi ít", tone: "neutral" };
  if (minutes <= 540) return { text: "đủ giấc", tone: "success" };
  return { text: "ngủ nhiều", tone: "neutral" };
}
