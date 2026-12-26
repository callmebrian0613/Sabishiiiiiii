import { readdirSync } from "node:fs";
import { join } from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ResultSchema, SYSTEM, short, type MediaType, type VisionOutcome } from "../schema";

export const name = "Anthropic";

/** Model mặc định. Đổi bằng ANTHROPIC_MODEL (vd claude-haiku-5-5 để rẻ hơn ~40 lần). */
export const model = () => process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

/**
 * SDK tự tìm thông tin đăng nhập theo thứ tự: ANTHROPIC_API_KEY → ANTHROPIC_AUTH_TOKEN
 * → profile do `ant auth login` lưu trên đĩa. Hàm này phải kiểm cả ba, nếu không
 * người đã `ant auth login` vẫn bị ẩn mất nút dù gọi API được.
 */
export function isConfigured() {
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

export const missingConfig =
  "Chưa cấu hình Anthropic: thêm ANTHROPIC_API_KEY vào .env, hoặc chạy `ant auth login`.";

export async function estimate(
  base64: string,
  mediaType: MediaType,
  text: string,
): Promise<VisionOutcome> {
  // Khởi tạo KHÔNG truyền apiKey: để SDK tự dò theo thứ tự ưu tiên của nó
  // (biến môi trường trước, rồi tới profile của `ant auth login`).
  const client = new Anthropic();

  try {
    const res = await client.beta.messages.parse({
      model: model(),
      max_tokens: 4000,
      system: SYSTEM,
      // Nếu bộ lọc an toàn từ chối, API tự chạy lại trên model dự phòng trong cùng một lần gọi.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { format: zodOutputFormat(ResultSchema), effort: "medium" },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            { type: "text", text },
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
 * Luôn log nguyên văn lỗi ra console server. Có lần hàm này gán MỌI lỗi 400 thành
 * "ảnh không hợp lệ hoặc quá lớn", nên nguyên nhân thật (tham số sai, hết credit…)
 * bị giấu mất và không ai gỡ được.
 */
function toVietnameseError(e: unknown): string {
  console.error("[food-vision/anthropic] lỗi khi gọi API:", e);

  if (e instanceof Anthropic.AuthenticationError) {
    return "Xác thực thất bại. Chạy lại `ant auth login`, hoặc kiểm tra ANTHROPIC_API_KEY trong .env.";
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return "Tài khoản không có quyền dùng model này. Kiểm tra org/workspace bằng `ant auth status`.";
  }
  if (e instanceof Anthropic.NotFoundError) {
    return `Không có model "${model()}". Chạy \`npm run ai:models\` rồi đặt ANTHROPIC_MODEL cho đúng.`;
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
    if (/image|media_type|base64/i.test(msg)) return `Ảnh không hợp lệ: ${short(msg)}`;
    return `Anthropic từ chối yêu cầu (${e.status}): ${short(msg)}`;
  }
  return "Không gọi được AI. Xem log của dev server để biết chi tiết.";
}
