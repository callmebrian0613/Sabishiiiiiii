import { readdirSync } from "node:fs";
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Nhận diện món ăn từ ảnh (AC-16).
//
// GIỚI HẠN THẬT SỰ CỦA CÁCH NÀY — nói rõ để không ai tưởng đây là cân tiểu ly:
//   • AI không thấy được lượng dầu mỡ và đường đã cho vào món. Tô phở nhiều mỡ gàu
//     và tô ít mỡ nhìn gần như nhau trên ảnh.
//   • AI không đo được khối lượng nếu trong ảnh không có vật tham chiếu. Chén cơm
//     đầy hay vơi có thể lệch nhau 30-40%.
// Vì vậy kết quả LUÔN đi vào form cho người dùng sửa trước khi lưu, không ghi thẳng,
// và mỗi món được đánh dấu `source: AI` để sau này nhìn lại biết số nào là máy đoán.

/** Mặc định dùng model mạnh nhất. Đổi bằng ANTHROPIC_MODEL trong .env (vd claude-haiku-5-5 để rẻ hơn ~40 lần). */
export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

/**
 * Có cách nào xác thực được với Anthropic chưa? Chưa có thì ẩn nút chụp ảnh,
 * phần còn lại của app vẫn chạy bình thường.
 *
 * SDK tự tìm thông tin đăng nhập theo thứ tự: ANTHROPIC_API_KEY → ANTHROPIC_AUTH_TOKEN
 * → profile do `ant auth login` lưu trên đĩa. Hàm này phải kiểm cả ba, nếu không
 * người đã `ant auth login` vẫn bị ẩn mất nút dù gọi API được.
 */
export function isAiConfigured() {
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return true;
  return hasCliProfile();
}

/** Profile của `ant auth login`: %APPDATA%\Anthropic trên Windows, ~/.config/anthropic nơi khác. */
function hasCliProfile() {
  try {
    const dir =
      process.env.ANTHROPIC_CONFIG_DIR ||
      (process.platform === "win32"
        ? process.env.APPDATA && join(process.env.APPDATA, "Anthropic")
        : process.env.HOME && join(process.env.HOME, ".config", "anthropic"));
    if (!dir) return false;
    return readdirSync(join(dir, "credentials")).some((f) => f.endsWith(".json"));
  } catch {
    return false; // chưa đăng nhập bao giờ → thư mục không tồn tại
  }
}

const FoodItemSchema = z.object({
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

const ResultSchema = z.object({
  isFood: z.boolean().describe("Ảnh có phải đồ ăn/thức uống không"),
  items: z.array(FoodItemSchema).describe("Mỗi món một mục. Ảnh không phải đồ ăn thì để mảng rỗng."),
  note: z.string().describe("Một câu tiếng Việt cho người dùng. Ảnh không phải đồ ăn thì nói rõ nhìn thấy gì."),
});

export type AiFoodItem = z.infer<typeof FoodItemSchema>;
export type AiFoodResult = z.infer<typeof ResultSchema>;

const SYSTEM = `Bạn ước tính dinh dưỡng món ăn từ ảnh, cho một app theo dõi tập gym của người Việt.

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

/** Ghép mô tả thành đoạn văn cho prompt. Không có mô tả thì trả về null. */
function hintText(hint?: FoodHint): string | null {
  const name = hint?.name?.trim();
  const note = hint?.note?.trim();
  if (!name && !note) return null;
  const lines = ["Người dùng mô tả thêm về bữa ăn này:"];
  if (name) lines.push(`- Tên món: ${name}`);
  if (note) lines.push(`- Nấu/gọi thế nào: ${note}`);
  return lines.join("\n");
}

/**
 * Gửi ảnh lên Claude, nhận về danh sách món + số liệu ước tính.
 * Không ghi gì vào database — việc đó do người dùng quyết định sau khi xem và sửa.
 */
export async function estimateFoodFromPhoto(
  base64: string,
  mediaType: "image/jpeg" | "image/png" | "image/webp",
  hint?: FoodHint,
): Promise<VisionOutcome> {
  if (!isAiConfigured()) {
    return { ok: false, error: "Chưa cấu hình: thêm ANTHROPIC_API_KEY vào .env, hoặc chạy `ant auth login`." };
  }

  // Khởi tạo KHÔNG truyền apiKey: để SDK tự dò theo thứ tự ưu tiên của nó
  // (biến môi trường trước, rồi tới profile của `ant auth login`).
  const client = new Anthropic();

  try {
    const res = await client.beta.messages.parse({
      model: AI_MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      // Nếu bộ lọc an toàn từ chối, API tự chạy lại trên model dự phòng trong cùng một lần gọi.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        format: zodOutputFormat(ResultSchema),
        effort: "medium",
      },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            {
              type: "text",
              text: ["Ảnh này có những món gì? Ước tính dinh dưỡng từng món.", hintText(hint)]
                .filter(Boolean)
                .join("\n\n"),
            },
          ],
        },
      ],
    });

    if (res.stop_reason === "refusal") {
      return { ok: false, error: "AI từ chối xử lý ảnh này. Chú nhập tay giúp cháu." };
    }
    const parsed = res.parsed_output;
    if (!parsed) return { ok: false, error: "AI trả về dữ liệu không đọc được. Thử chụp lại ảnh rõ hơn." };

    return { ok: true, result: parsed };
  } catch (e) {
    return { ok: false, error: toVietnameseError(e) };
  }
}

/**
 * Lỗi của SDK → câu tiếng Việt.
 *
 * Luôn log nguyên văn lỗi ra console server. Trước đây hàm này gán MỌI lỗi 400 thành
 * "ảnh không hợp lệ hoặc quá lớn", nên nguyên nhân thật (tham số sai, tài khoản chưa
 * bật tính năng, hết credit…) bị giấu mất và không ai gỡ được.
 *
 * Chỉ nói "ảnh có vấn đề" khi API thật sự nói về ảnh. Còn lại thì thừa nhận là không
 * rõ và đưa ra câu lỗi gốc — người dùng app này cũng chính là người sửa được nó.
 */
function toVietnameseError(e: unknown): string {
  console.error("[food-vision] lỗi khi gọi Anthropic:", e);

  if (e instanceof Anthropic.AuthenticationError) {
    return "Xác thực thất bại. Chạy lại `ant auth login`, hoặc kiểm tra ANTHROPIC_API_KEY trong .env.";
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return "Tài khoản không có quyền dùng model này. Kiểm tra org/workspace bằng `ant auth status`.";
  }
  if (e instanceof Anthropic.RateLimitError) return "Gọi quá nhanh, đợi một chút rồi thử lại.";
  if (e instanceof Anthropic.APIConnectionError) return "Không kết nối được tới Anthropic. Kiểm tra mạng.";

  if (e instanceof Anthropic.APIError) {
    const msg = e.message || "";
    if (/credit|balance|insufficient/i.test(msg)) {
      // Hay gặp nhất với tài khoản mới: `ant auth login` cấp danh tính chứ không cấp
      // tiền, và gói Claude.ai không bao gồm quyền gọi API. Hai ví khác nhau.
      return "Tài khoản Anthropic chưa có credit API. Nạp tối thiểu $5 ở platform.claude.com/buy_credits.";
    }
    if (/image|media_type|base64/i.test(msg)) {
      return `Ảnh không hợp lệ: ${short(msg)}`;
    }
    // Không đoán nữa — đưa thẳng câu lỗi gốc, kèm mã lỗi
    return `Anthropic từ chối yêu cầu (${e.status}): ${short(msg)}`;
  }
  return "Không gọi được AI. Xem log của dev server để biết chi tiết.";
}

/** Cắt bớt cho vừa một dòng trên điện thoại, nhưng giữ đủ để tra cứu được. */
function short(msg: string) {
  return msg.length > 200 ? `${msg.slice(0, 200)}…` : msg;
}
