import type { FoodSource, MealSlot } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Nhật ký dinh dưỡng (AC-15).
//
// MỌI số liệu ở đây là ƯỚC TÍNH. Món seed là ước lượng trung bình; món nấu sẵn
// dao động rất lớn giữa các quán. Dùng để thấy XU HƯỚNG ăn nhiều hay ít hơn mức
// cần, không dùng để tính chính xác từng kcal.
//
// Quy ước lưu: FoodLog.kcal/protein/carb/fat là số liệu của MỘT khẩu phần
// (chụp lại lúc ghi). Tổng thực tế = số đó × quantity. Nhờ vậy sửa số phần ăn
// không cần tính lại, và sửa món trong thư viện không làm sai lịch sử đã ghi.

export const MEAL_SLOTS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;

export const MEAL_LABEL: Record<MealSlot, string> = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Ăn vặt",
};

export const MEAL_ICON: Record<MealSlot, string> = {
  BREAKFAST: "🌅",
  LUNCH: "🍚",
  DINNER: "🌙",
  SNACK: "🍪",
};

/** Khung giờ gợi ý bữa đang tới, để nút "+ Ghi món" chọn sẵn đúng bữa. */
export function slotForHour(hour: number): MealSlot {
  if (hour < 10) return "BREAKFAST";
  if (hour < 15) return "LUNCH";
  if (hour < 21) return "DINNER";
  return "SNACK";
}

export type LoggedFood = {
  id: string;
  slot: MealSlot;
  source: FoodSource;
  name: string;
  quantity: number;
  kcal: number;
  proteinG: number | null;
  carbG: number | null;
  fatG: number | null;
};

export type Totals = { kcal: number; proteinG: number; carbG: number; fatG: number };

/** Cộng dồn một danh sách món đã ghi (đã nhân số phần ăn). */
export function totals(logs: LoggedFood[]): Totals {
  const t = { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 };
  for (const l of logs) {
    t.kcal += l.kcal * l.quantity;
    t.proteinG += (l.proteinG ?? 0) * l.quantity;
    t.carbG += (l.carbG ?? 0) * l.quantity;
    t.fatG += (l.fatG ?? 0) * l.quantity;
  }
  return { kcal: Math.round(t.kcal), proteinG: Math.round(t.proteinG), carbG: Math.round(t.carbG), fatG: Math.round(t.fatG) };
}

/** Gom món theo bữa, giữ nguyên thứ tự bữa trong ngày. */
export function bySlot(logs: LoggedFood[]) {
  return MEAL_SLOTS.map((slot) => {
    const items = logs.filter((l) => l.slot === slot);
    return { slot, items, total: totals(items) };
  });
}

/**
 * Gợi ý lượng đạm nên ăn: 1.6 g/kg khi tập tạ.
 * Mốc tham khảo phổ biến cho người tập sức mạnh, KHÔNG phải lời khuyên y tế.
 */
export const PROTEIN_PER_KG = 1.6;
export function proteinTarget(weightKg: number | null) {
  return weightKg == null ? null : Math.round(weightKg * PROTEIN_PER_KG);
}

/** Món đã ghi trong một ngày. */
export async function getDayFoods(userId: string, date: Date): Promise<LoggedFood[]> {
  return prisma.foodLog.findMany({
    where: { userId, date },
    orderBy: { createdAt: "asc" },
    select: { id: true, slot: true, source: true, name: true, quantity: true, kcal: true, proteinG: true, carbG: true, fatG: true },
  });
}

/** Tổng kcal đã ghi theo từng ngày trong khoảng — dùng cho nhật ký và biểu đồ. */
export async function getKcalByDate(userId: string, from: Date, to: Date) {
  const rows = await prisma.foodLog.findMany({
    where: { userId, date: { gte: from, lte: to } },
    select: { date: true, kcal: true, quantity: true },
  });
  const map = new Map<number, number>();
  for (const r of rows) map.set(r.date.getTime(), (map.get(r.date.getTime()) ?? 0) + r.kcal * r.quantity);
  return new Map([...map].map(([k, v]) => [k, Math.round(v)]));
}

/**
 * Toàn bộ món người dùng chọn được: món riêng của họ + món dùng chung.
 * Trả về MỘT LẦN rồi lọc ngay trong trình duyệt — thư viện chỉ cỡ trăm món,
 * nên lọc tại chỗ là tức thì, thay vì mỗi lần gõ lại nạp lại cả trang.
 * `limit` là van an toàn phòng khi ai đó tích lũy quá nhiều món riêng.
 */
export async function getPickableFoods(userId: string, limit = 500) {
  const [recentIds, all] = await Promise.all([
    recentFoodIds(userId),
    prisma.food.findMany({
      where: { OR: [{ userId }, { userId: null }] },
      orderBy: { name: "asc" },
      take: limit,
      select: { id: true, name: true, nameEn: true, servingLabel: true, kcal: true, proteinG: true, source: true },
    }),
  ]);
  // Món hay ghi gần đây lên đầu, phần còn lại giữ thứ tự chữ cái
  const rank = new Map(recentIds.map((id, i) => [id, i]));
  return all.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
}

/** Id các món được ghi nhiều nhất trong 30 ngày qua, nhiều nhất trước. */
async function recentFoodIds(userId: string, limit = 20) {
  const since = new Date(Date.now() - 30 * 86400000);
  const top = await prisma.foodLog.groupBy({
    by: ["foodId"],
    where: { userId, foodId: { not: null }, createdAt: { gte: since } },
    _count: { foodId: true },
    orderBy: { _count: { foodId: "desc" } },
    take: limit,
  });
  return top.map((t) => t.foodId).filter((id): id is string => id != null);
}

/** Món được ghi nhiều nhất gần đây (30 ngày), để đỡ phải tìm lại mỗi lần. */
export async function recentFoods(userId: string, limit = 30) {
  const since = new Date(Date.now() - 30 * 86400000);
  const top = await prisma.foodLog.groupBy({
    by: ["foodId"],
    where: { userId, foodId: { not: null }, createdAt: { gte: since } },
    _count: { foodId: true },
    orderBy: { _count: { foodId: "desc" } },
    take: limit,
  });
  const ids = top.map((t) => t.foodId).filter((id): id is string => id != null);
  if (ids.length === 0) {
    // Chưa ghi gì: đưa ra vài món phổ biến để không thấy danh sách rỗng
    return prisma.food.findMany({ where: { OR: [{ userId }, { userId: null }] }, orderBy: { name: "asc" }, take: limit });
  }
  const foods = await prisma.food.findMany({ where: { id: { in: ids } } });
  const order = new Map(ids.map((id, i) => [id, i]));
  return foods.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
