"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export type BodyFormState = { ok?: boolean; error?: string; message?: string } | null;

class FieldError extends Error {}

function num(fd: FormData, key: string, min: number, max: number, label: string, int = false) {
  const raw = String(fd.get(key) ?? "").trim().replace(",", ".");
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
    throw new FieldError(int ? `${label} phải là số nguyên từ ${min} đến ${max}` : `${label} phải từ ${min} đến ${max}`);
  }
  return int ? n : Math.round(n * 10) / 10; // 1 chữ số thập phân
}

/** "YYYY-MM-DD" → Date UTC (cột @db.Date). Không cho ngày tương lai, tối đa 3 năm trước. */
function parseDate(raw: FormDataEntryValue | null) {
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

/**
 * Ghi chỉ số 1 ngày: cân nặng, số đo vòng, calo nạp / đốt.
 * Ô để trống = xóa giá trị đó; xóa trống hết thì xóa luôn bản ghi của ngày.
 */
export async function saveBodyEntry(_prev: BodyFormState, fd: FormData): Promise<BodyFormState> {
  try {
    const date = parseDate(fd.get("date"));
    const body = {
      weightKg: num(fd, "weightKg", 20, 300, "Cân nặng (kg)"),
      chestCm: num(fd, "chestCm", 40, 200, "Vòng ngực (cm)"),
      waistCm: num(fd, "waistCm", 40, 200, "Vòng eo (cm)"),
      armCm: num(fd, "armCm", 15, 80, "Vòng tay (cm)"),
      thighCm: num(fd, "thighCm", 25, 120, "Vòng đùi (cm)"),
      calfCm: num(fd, "calfCm", 20, 80, "Bắp chân (cm)"),
    };
    const cal = {
      caloriesIn: num(fd, "caloriesIn", 0, 15000, "Calo nạp", true),
      caloriesOut: num(fd, "caloriesOut", 0, 15000, "Calo đốt", true),
    };
    const key = { userId_date: { userId: CURRENT_USER_ID, date } };
    const hasBody = Object.values(body).some((v) => v != null);
    const hasCal = Object.values(cal).some((v) => v != null);

    await prisma.$transaction([
      hasBody
        ? prisma.bodyMetric.upsert({ where: key, create: { userId: CURRENT_USER_ID, date, ...body }, update: body })
        : prisma.bodyMetric.deleteMany({ where: { userId: CURRENT_USER_ID, date } }),
      hasCal
        ? prisma.dailyCalorie.upsert({ where: key, create: { userId: CURRENT_USER_ID, date, ...cal }, update: cal })
        : prisma.dailyCalorie.deleteMany({ where: { userId: CURRENT_USER_ID, date } }),
    ]);

    revalidatePath("/me");
    const label = `${date.getUTCDate()}/${date.getUTCMonth() + 1}`;
    return { ok: true, message: hasBody || hasCal ? `Đã lưu ngày ${label}` : `Đã xóa dữ liệu ngày ${label}` };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Hồ sơ: chiều cao (BMI), cân nặng lúc bắt đầu, thời gian nghỉ mặc định (tầng 3 của rest timer). */
export async function saveProfile(_prev: BodyFormState, fd: FormData): Promise<BodyFormState> {
  try {
    const heightCm = num(fd, "heightCm", 100, 250, "Chiều cao (cm)");
    const startWeightKg = num(fd, "startWeightKg", 20, 300, "Cân nặng ban đầu (kg)");
    const rest = num(fd, "defaultRestSec", 15, 600, "Nghỉ mặc định (giây)", true);
    await prisma.user.update({
      where: { id: CURRENT_USER_ID },
      data: { heightCm, startWeightKg, ...(rest != null && { defaultRestSec: rest }) },
    });
    revalidatePath("/me");
    return { ok: true, message: "Đã lưu hồ sơ" };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}
