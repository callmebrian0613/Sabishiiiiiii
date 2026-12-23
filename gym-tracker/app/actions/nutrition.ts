"use server";

import { revalidatePath } from "next/cache";
import { FieldError, num, oneOf, parseDate, requiredNum, text } from "@/lib/form";
import { MEAL_SLOTS } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export type NutritionState = { ok?: boolean; error?: string; message?: string } | null;

/** Giới hạn chung cho một khẩu phần — chặn số vô lý (gõ nhầm 2000 thay vì 200). */
const KCAL_MAX = 5000;
const MACRO_MAX = 500;
const QTY_MAX = 20;

function macros(fd: FormData) {
  return {
    kcal: requiredNum(fd, "kcal", 0, KCAL_MAX, "Calo"),
    proteinG: num(fd, "proteinG", 0, MACRO_MAX, "Đạm (g)"),
    carbG: num(fd, "carbG", 0, MACRO_MAX, "Tinh bột (g)"),
    fatG: num(fd, "fatG", 0, MACRO_MAX, "Béo (g)"),
  };
}

function done(message: string): NutritionState {
  revalidatePath("/nutrition");
  revalidatePath("/me");
  revalidatePath("/");
  return { ok: true, message };
}

/**
 * Ghi một món có sẵn trong thư viện vào một bữa.
 * Số liệu được chụp lại từ Food tại thời điểm ghi — sửa Food sau này không đổi lịch sử.
 */
export async function logFood(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const date = parseDate(fd.get("date"));
    const slot = oneOf(fd, "slot", MEAL_SLOTS, "Bữa ăn");
    const quantity = requiredNum(fd, "quantity", 0.1, QTY_MAX, "Số phần ăn");
    const foodId = String(fd.get("foodId") ?? "");
    if (!foodId) throw new FieldError("Chưa chọn món");

    const userId = await getCurrentUserId();
    // Chỉ cho ghi món dùng chung hoặc món của chính mình
    const food = await prisma.food.findFirst({ where: { id: foodId, OR: [{ userId }, { userId: null }] } });
    if (!food) throw new FieldError("Không tìm thấy món này");

    await prisma.foodLog.create({
      data: {
        userId,
        date,
        slot,
        foodId: food.id,
        source: food.source,
        name: food.name,
        quantity,
        kcal: food.kcal,
        proteinG: food.proteinG,
        carbG: food.carbG,
        fatG: food.fatG,
      },
    });
    return done(`Đã ghi ${food.name}`);
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/**
 * Ghi nhanh một món không có trong thư viện: tự gõ tên + calo.
 * Tick "Lưu vào thư viện" thì tạo luôn Food riêng của người dùng để lần sau bấm nhanh.
 */
export async function quickAddFood(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const date = parseDate(fd.get("date"));
    const slot = oneOf(fd, "slot", MEAL_SLOTS, "Bữa ăn");
    const name = text(fd, "name", 100, "Tên món");
    if (!name) throw new FieldError("Chưa nhập tên món");
    const quantity = requiredNum(fd, "quantity", 0.1, QTY_MAX, "Số phần ăn");
    const m = macros(fd);
    const servingLabel = text(fd, "servingLabel", 40, "Khẩu phần") ?? "1 phần";
    const save = fd.get("saveToLibrary") === "on";

    const userId = await getCurrentUserId();
    let foodId: string | null = null;
    if (save) {
      const food = await prisma.food.create({
        data: { userId, name, source: "USER", servingLabel, ...m },
      });
      foodId = food.id;
    }
    await prisma.foodLog.create({ data: { userId, date, slot, foodId, name, quantity, ...m } });
    return done(save ? `Đã ghi và lưu "${name}" vào thư viện` : `Đã ghi ${name}`);
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Sửa số phần ăn của một dòng đã ghi (số liệu/khẩu phần giữ nguyên). */
export async function updateFoodLogQuantity(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const id = String(fd.get("id") ?? "");
    const quantity = requiredNum(fd, "quantity", 0.1, QTY_MAX, "Số phần ăn");
    const userId = await getCurrentUserId();
    const { count } = await prisma.foodLog.updateMany({ where: { id, userId }, data: { quantity } });
    if (count === 0) throw new FieldError("Không tìm thấy món đã ghi");
    revalidatePath("/nutrition");
    revalidatePath("/me");
    return { ok: true, message: "Đã cập nhật" };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Xóa một dòng đã ghi. */
export async function deleteFoodLog(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const id = String(fd.get("id") ?? "");
    const userId = await getCurrentUserId();
    const { count } = await prisma.foodLog.deleteMany({ where: { id, userId } });
    if (count === 0) throw new FieldError("Không tìm thấy món đã ghi");
    revalidatePath("/nutrition");
    revalidatePath("/me");
    revalidatePath("/");
    return { ok: true, message: "Đã xóa" };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Ghi lượng nước uống trong ngày (ml). Để trống = xóa. */
export async function saveWater(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const date = parseDate(fd.get("date"));
    const waterMl = num(fd, "waterMl", 0, 10000, "Lượng nước (ml)", true);
    const userId = await getCurrentUserId();
    const key = { userId_date: { userId, date } };
    const existing = await prisma.dailyCalorie.findUnique({ where: key });

    if (waterMl == null && existing && existing.caloriesIn == null && existing.caloriesOut == null) {
      // Bản ghi chỉ còn mỗi nước → xóa hẳn cho sạch
      await prisma.dailyCalorie.delete({ where: key });
    } else {
      await prisma.dailyCalorie.upsert({ where: key, create: { userId, date, waterMl }, update: { waterMl } });
    }
    return done(waterMl == null ? "Đã xóa lượng nước" : `Đã ghi ${waterMl} ml`);
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Sửa số liệu một món trong thư viện. Chỉ sửa được món của chính mình. */
export async function updateFood(_prev: NutritionState, fd: FormData): Promise<NutritionState> {
  try {
    const id = String(fd.get("id") ?? "");
    const name = text(fd, "name", 100, "Tên món");
    if (!name) throw new FieldError("Chưa nhập tên món");
    const servingLabel = text(fd, "servingLabel", 40, "Khẩu phần") ?? "1 phần";
    const m = macros(fd);
    const userId = await getCurrentUserId();

    const own = await prisma.food.findFirst({ where: { id, userId } });
    if (!own) {
      // Món dùng chung: không sửa trực tiếp (người khác cũng đang dùng) —
      // tạo bản sao riêng với số liệu của mình.
      const shared = await prisma.food.findFirst({ where: { id, userId: null } });
      if (!shared) throw new FieldError("Không tìm thấy món này");
      await prisma.food.create({ data: { userId, name, source: "USER", servingLabel, ...m } });
      revalidatePath("/nutrition");
      return { ok: true, message: `Đã tạo bản riêng của "${name}" với số liệu của chú` };
    }
    await prisma.food.update({ where: { id }, data: { name, servingLabel, ...m } });
    revalidatePath("/nutrition");
    return { ok: true, message: "Đã lưu món" };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}
