// Helper validate dùng chung cho các Server Action có form.
// Mọi thông báo lỗi đều bằng tiếng Việt, hiện thẳng cho người dùng.

/** Lỗi do người dùng nhập sai — action bắt lại và trả về `{ error }` thay vì ném 500. */
export class FieldError extends Error {}

/**
 * Đọc một ô số. Ô để trống → null (nghĩa là "không ghi"/"xóa giá trị").
 * Chấp nhận dấu phẩy thập phân kiểu Việt Nam ("67,5").
 */
export function num(fd: FormData, key: string, min: number, max: number, label: string, int = false) {
  const raw = String(fd.get(key) ?? "").trim().replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
    throw new FieldError(int ? `${label} phải là số nguyên từ ${min} đến ${max}` : `${label} phải từ ${min} đến ${max}`);
  }
  return int ? n : Math.round(n * 10) / 10; // 1 chữ số thập phân
}

/** Như `num` nhưng bắt buộc phải có. */
export function requiredNum(fd: FormData, key: string, min: number, max: number, label: string, int = false) {
  const v = num(fd, key, min, max, label, int);
  if (v == null) throw new FieldError(`Chưa nhập ${label.toLowerCase()}`);
  return v;
}

/** Đọc ô chữ, cắt khoảng trắng và giới hạn độ dài. Trống → null. */
export function text(fd: FormData, key: string, maxLen: number, label: string) {
  const raw = String(fd.get(key) ?? "").trim();
  if (!raw) return null;
  if (raw.length > maxLen) throw new FieldError(`${label} tối đa ${maxLen} ký tự`);
  return raw;
}

/** "YYYY-MM-DD" → Date UTC (cột @db.Date). Không cho ngày tương lai, tối đa 3 năm trước. */
export function parseDate(raw: FormDataEntryValue | null) {
  const m = String(raw ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new FieldError("Ngày không hợp lệ");
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCDate() !== +m[3]) throw new FieldError("Ngày không hợp lệ");
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (d.getTime() > today) throw new FieldError("Không ghi được cho ngày trong tương lai");
  if (today - d.getTime() > 3 * 366 * 86400000) throw new FieldError("Ngày quá xa (tối đa 3 năm trước)");
  return d;
}

/** Chọn một giá trị trong danh sách cho trước (enum của Prisma). */
export function oneOf<T extends string>(fd: FormData, key: string, allowed: readonly T[], label: string): T {
  const v = String(fd.get(key) ?? "");
  if (!(allowed as readonly string[]).includes(v)) throw new FieldError(`${label} không hợp lệ`);
  return v as T;
}
