"use server";

import { revalidatePath } from "next/cache";
import { estimateFoodFromPhoto, type AiFoodItem } from "@/lib/ai/food-vision";
import { FieldError, oneOf, parseDate, text } from "@/lib/form";
import { MEAL_SLOTS } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

/**
 * Ảnh đã thu nhỏ ở client còn ~100-250 KB. Phải để DƯỚI 1 MB vì Next chặn body của
 * Server Action ở mức đó: vượt ngưỡng là lỗi 500 thô, người dùng không hiểu gì cả.
 * Ngưỡng này thấp hơn để thông báo tiếng Việt bên dưới còn kịp chạy.
 */
const MAX_BASE64 = 900_000;
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];

export type PhotoState =
  | { ok: true; items: AiFoodItem[]; note: string; isFood: boolean }
  | { ok?: false; error: string }
  | null;

/**
 * Nhận diện món từ ảnh. **Không lưu gì cả** — chỉ trả về bản nháp để người dùng
 * xem, sửa rồi mới bấm ghi (xem `logAiFoods`).
 */
export async function estimatePhoto(_prev: PhotoState, fd: FormData): Promise<PhotoState> {
  try {
    // Bắt đăng nhập trước khi gọi API mất tiền
    await getCurrentUserId();

    const base64 = String(fd.get("image") ?? "");
    if (!base64) throw new FieldError("Chưa chọn ảnh");
    if (base64.length > MAX_BASE64) throw new FieldError("Ảnh quá lớn. Thử chụp lại.");

    const mt = String(fd.get("mediaType") ?? "");
    if (!(MEDIA_TYPES as readonly string[]).includes(mt)) throw new FieldError("Định dạng ảnh không hỗ trợ");

    // Mô tả người dùng tự gõ — ảnh không cho biết món nấu/gọi thế nào
    const hint = {
      name: text(fd, "hintName", 100, "Tên món"),
      note: text(fd, "hintNote", 300, "Ghi chú"),
    };

    const out = await estimateFoodFromPhoto(base64, mt as MediaType, hint);
    if (!out.ok) return { error: out.error };

    const { isFood, items, note } = out.result;
    if (!isFood || items.length === 0) {
      return { error: note || "Ảnh này không phải đồ ăn." };
    }
    return { ok: true, items, note, isFood };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}

/** Giới hạn giống `quickAddFood` — số do AI đoán cũng phải nằm trong khoảng hợp lý. */
const KCAL_MAX = 5000;
const MACRO_MAX = 500;
const QTY_MAX = 20;

function nums(fd: FormData, key: string, min: number, max: number, label: string) {
  return fd.getAll(key).map((raw) => {
    const s = String(raw).trim().replace(",", ".");
    if (!s) return null;
    const n = Number(s);
    if (!Number.isFinite(n) || n < min || n > max) throw new FieldError(`${label} phải từ ${min} đến ${max}`);
    return Math.round(n * 10) / 10;
  });
}

/**
 * Ghi các món người dùng đã xem và sửa lại từ kết quả AI.
 * Đánh dấu `source: AI` ở Food để sau này phân biệt được số nào do máy đoán.
 */
export async function logAiFoods(_prev: PhotoState, fd: FormData): Promise<PhotoState> {
  try {
    const date = parseDate(fd.get("date"));
    const slot = oneOf(fd, "slot", MEAL_SLOTS, "Bữa ăn");

    const names = fd.getAll("name").map((v) => String(v).trim());
    const keep = fd.getAll("keep").map((v) => String(v) === "1");
    const servings = fd.getAll("servingLabel").map((v) => String(v).trim() || "1 phần");
    const qty = nums(fd, "quantity", 0.1, QTY_MAX, "Số phần ăn");
    const kcal = nums(fd, "kcal", 0, KCAL_MAX, "Calo");
    const prot = nums(fd, "proteinG", 0, MACRO_MAX, "Đạm (g)");
    const carb = nums(fd, "carbG", 0, MACRO_MAX, "Tinh bột (g)");
    const fat = nums(fd, "fatG", 0, MACRO_MAX, "Béo (g)");

    const n = names.length;
    if (n === 0) throw new FieldError("Không có món nào để ghi");
    if ([keep, servings, qty, kcal, prot, carb, fat].some((a) => a.length !== n)) {
      throw new FieldError("Dữ liệu biểu mẫu không khớp");
    }

    const rows = [];
    for (let i = 0; i < n; i++) {
      if (!keep[i]) continue; // người dùng bỏ tick món này
      if (!names[i]) throw new FieldError("Tên món không được để trống");
      if (names[i].length > 100) throw new FieldError("Tên món tối đa 100 ký tự");
      if (kcal[i] == null) throw new FieldError(`Chưa có calo cho "${names[i]}"`);
      // FoodLog không có cột khẩu phần. Ghép vào tên để sau này còn biết ước tính
      // đó là cho tô nhỏ hay tô lớn — thiếu thông tin này thì con số kcal vô nghĩa.
      const serving = servings[i].slice(0, 40);
      const name =
        serving && !names[i].toLowerCase().includes(serving.toLowerCase())
          ? `${names[i]} (${serving})`.slice(0, 100)
          : names[i];
      rows.push({
        name,
        quantity: qty[i] ?? 1,
        kcal: kcal[i]!,
        proteinG: prot[i],
        carbG: carb[i],
        fatG: fat[i],
      });
    }
    if (rows.length === 0) throw new FieldError("Chú chưa chọn món nào để ghi");

    const userId = await getCurrentUserId();
    // Món do AI đoán KHÔNG tạo bản ghi Food: mỗi lần chụp lại sinh một món gần-trùng
    // sẽ làm rác thư viện. Số liệu đã nằm đủ trong FoodLog, và cột `source` giữ lại
    // dấu vết rằng đây là máy đoán. Muốn dùng lại thì tự nhập và tick lưu vào thư viện.
    await prisma.foodLog.createMany({
      data: rows.map((r) => ({
        userId,
        date,
        slot,
        source: "AI" as const,
        name: r.name,
        quantity: r.quantity,
        kcal: r.kcal,
        proteinG: r.proteinG,
        carbG: r.carbG,
        fatG: r.fatG,
      })),
    });

    revalidatePath("/nutrition");
    revalidatePath("/me");
    revalidatePath("/");
    return { ok: true, items: [], note: `Đã ghi ${rows.length} món`, isFood: true };
  } catch (e) {
    if (e instanceof FieldError) return { error: e.message };
    throw e;
  }
}
