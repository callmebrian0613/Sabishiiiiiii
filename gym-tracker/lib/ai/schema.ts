import { z } from "zod";

// Phần dùng chung cho mọi nhà cung cấp AI: hình dạng dữ liệu và prompt.
// File này KHÔNG import SDK nào — để client component lỡ import type cũng không kéo SDK vào bundle.

export const FoodItemSchema = z.object({
  name: z.string().describe("Tên món bằng tiếng Việt, vd 'Cơm tấm sườn nướng'"),
  servingLabel: z.string().describe("Mô tả khẩu phần nhìn thấy, vd '1 đĩa', '1 tô vừa', '150 g'"),
  quantity: z.number().describe("Số khẩu phần trong ảnh, thường là 1"),
  kcal: z.number().describe("Calo ước tính cho MỘT khẩu phần"),
  proteinG: z.number().describe("Đạm (g) cho một khẩu phần"),
  carbG: z.number().describe("Tinh bột (g) cho một khẩu phần"),
  fatG: z.number().describe("Béo (g) cho một khẩu phần"),
  confidence: z.enum(["cao", "vừa", "thấp"]).describe("Mức tự tin về con số calo"),
  uncertainty: z.string().describe("Một câu ngắn: điều gì trong ảnh không đoán được, vd 'không rõ lượng dầu'"),
});

export const ResultSchema = z.object({
  isFood: z.boolean().describe("Ảnh có phải đồ ăn/thức uống không"),
  items: z.array(FoodItemSchema).describe("Mỗi món một mục. Ảnh không phải đồ ăn thì để mảng rỗng."),
  note: z.string().describe("Một câu tiếng Việt cho người dùng. Ảnh không phải đồ ăn thì nói rõ nhìn thấy gì."),
});

export type AiFoodItem = z.infer<typeof FoodItemSchema>;
export type AiFoodResult = z.infer<typeof ResultSchema>;

export type MediaType = "image/jpeg" | "image/png" | "image/webp";

export type VisionOutcome =
  | { ok: true; result: AiFoodResult }
  | { ok: false; error: string };

/** Mô tả người dùng tự gõ. Ảnh không nói được những chuyện này. */
export type FoodHint = {
  /** Tên món nếu người dùng biết, vd "Phở bò tái nạm" */
  name?: string | null;
  /** Nấu/gọi thế nào, vd "không bánh phở, nhiều thịt, ít béo" */
  note?: string | null;
};

export const SYSTEM = `Bạn ước tính dinh dưỡng món ăn từ ảnh, cho một app theo dõi tập gym của người Việt.

Nguyên tắc:
- Dùng tên món tiếng Việt. Nhận ra món Việt (phở, bún bò, cơm tấm, bánh mì, hủ tiếu, chè...).
- Mỗi món ăn riêng biệt trong ảnh là một mục. Cơm + thịt kho + canh = ba mục, không gộp thành "cơm phần".
- Số liệu tính cho MỘT khẩu phần như nhìn thấy trong ảnh. quantity là số khẩu phần đó.
- Ước tính khẩu phần theo vật tham chiếu trong ảnh (đũa, thìa, chén, tay, bàn). Không có gì tham chiếu
  thì giả định kích cỡ phổ biến ở hàng quán Việt Nam và hạ confidence xuống.
- confidence "thấp" khi: không rõ khối lượng, món chiên xào không đoán được lượng dầu, hoặc có nước sốt/nước dùng
  che mất phần bên dưới. Đừng ngại chọn "thấp" — người dùng sẽ sửa lại.
- uncertainty viết ngắn gọn, cụ thể, tiếng Việt. Không viết "có thể sai số".
- Ảnh không phải đồ ăn: isFood = false, items rỗng, note nói rõ nhìn thấy gì.

NẾU NGƯỜI DÙNG CÓ MÔ TẢ THÊM — đây là thông tin bạn KHÔNG thể lấy từ ảnh:
- Họ biết món được nấu và gọi thế nào, bạn thì không. Về nguyên liệu, cách chế biến và cách gọi món,
  TIN MÔ TẢ hơn suy đoán từ ảnh. "Không bánh phở" thì bỏ hẳn phần tinh bột đó, dù trong ảnh trông như có.
  "Nhiều thịt", "ít béo", "không nước dùng", "thêm trứng" — áp dụng đúng như vậy vào con số.
- Về KHỐI LƯỢNG và số phần thì vẫn dựa vào ảnh, trừ khi mô tả nói rõ (vd "tô lớn", "2 phần").
- Mô tả giải quyết được chỗ mơ hồ nào thì NÂNG confidence lên tương ứng, và uncertainty chỉ còn nêu
  những gì mô tả vẫn chưa trả lời.
- Mô tả mâu thuẫn hẳn với ảnh (mô tả "salad" mà ảnh là tô bún) thì cứ theo ảnh, và nói rõ chỗ lệch trong note.

Đừng làm tròn đẹp (250, 500) nếu ước tính thật khác — số lẻ phản ánh đúng hơn.`;

/** Ghép mô tả của người dùng vào câu hỏi gửi cho AI. */
export function userText(hint?: FoodHint): string {
  const name = hint?.name?.trim();
  const note = hint?.note?.trim();
  const head = "Ảnh này có những món gì? Ước tính dinh dưỡng từng món.";
  if (!name && !note) return head;
  const lines = ["Người dùng mô tả thêm về bữa ăn này:"];
  if (name) lines.push(`- Tên món: ${name}`);
  if (note) lines.push(`- Nấu/gọi thế nào: ${note}`);
  return `${head}\n\n${lines.join("\n")}`;
}

/** Cắt bớt cho vừa một dòng trên điện thoại, nhưng giữ đủ để tra cứu được. */
export function short(msg: string) {
  return msg.length > 200 ? `${msg.slice(0, 200)}…` : msg;
}
