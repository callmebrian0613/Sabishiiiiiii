import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { ResultSchema, SYSTEM, short, type MediaType, type VisionOutcome } from "../schema";

export const name = "OpenAI";

/** Model mặc định. Danh sách model đổi liên tục — `npm run ai:models` in ra đúng những gì key gọi được. */
export const model = () => process.env.OPENAI_MODEL || "gpt-5-mini";

/**
 * Trỏ sang dịch vụ khác nói cùng giao thức OpenAI. Đáng chú ý nhất là Gemini,
 * vốn có gói miễn phí không cần thẻ:
 *   OPENAI_BASE_URL="https://generativelanguage.googleapis.com/v1beta/openai/"
 */
export const baseUrl = () => process.env.OPENAI_BASE_URL || undefined;

export function isConfigured() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export const missingConfig = "Chưa cấu hình OpenAI: thêm OPENAI_API_KEY vào .env.";

export async function estimate(
  base64: string,
  mediaType: MediaType,
  text: string,
): Promise<VisionOutcome> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: baseUrl() });

  try {
    // KHÔNG đặt max_completion_tokens hay temperature: mỗi nhà cung cấp (và mỗi đời model
    // của OpenAI) nhận một tên tham số khác nhau, đặt vào là hỏng khi đổi nhà cung cấp.
    // Độ dài đã bị chặn sẵn bởi JSON schema bên dưới.
    const res = await client.chat.completions.parse({
      model: model(),
      response_format: zodResponseFormat(ResultSchema, "uoc_tinh_dinh_duong"),
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: [
            { type: "image_url", image_url: { url: `data:${mediaType};base64,${base64}` } },
            { type: "text", text },
          ],
        },
      ],
    });

    const choice = res.choices[0];
    if (choice?.message.refusal) {
      return { ok: false, error: "AI từ chối xử lý ảnh này. Chú nhập tay giúp cháu." };
    }
    const parsed = choice?.message.parsed;
    if (!parsed) return { ok: false, error: "AI trả về dữ liệu không đọc được. Thử chụp lại ảnh rõ hơn." };
    return { ok: true, result: parsed };
  } catch (e) {
    return { ok: false, error: toVietnameseError(e) };
  }
}

function toVietnameseError(e: unknown): string {
  console.error("[food-vision/openai] lỗi khi gọi API:", e);

  if (e instanceof OpenAI.AuthenticationError) {
    return "Key không hợp lệ. Kiểm tra OPENAI_API_KEY trong .env.";
  }
  if (e instanceof OpenAI.PermissionDeniedError) {
    return "Key không có quyền dùng model này. Chạy `npm run ai:models` xem key gọi được model nào.";
  }
  if (e instanceof OpenAI.NotFoundError) {
    return `Không có model "${model()}". Chạy \`npm run ai:models\` rồi đặt OPENAI_MODEL cho đúng.`;
  }
  if (e instanceof OpenAI.RateLimitError) {
    const msg = e.message || "";
    // Nhập nhằng cố ý của OpenAI: hết tiền cũng trả về 429 như gọi quá nhanh.
    // Phải phân biệt, nếu không người dùng ngồi đợi một chỗ không bao giờ hết.
    // Regex để RỘNG có chủ ý: mỗi dịch vụ tương thích OpenAI (Gemini, OpenRouter…)
    // viết một kiểu — 'insufficient_quota', 'insufficient credit balance',
    // 'billing hard limit reached'. Thu hẹp lại là lỗi quay về.
    if (/insufficient|quota|billing|credit|balance/i.test(msg)) {
      return "Tài khoản hết credit. Nạp thêm ở platform.openai.com/settings/organization/billing.";
    }
    return "Gọi quá nhanh hoặc chạm hạn mức miễn phí. Đợi một chút rồi thử lại.";
  }
  if (e instanceof OpenAI.APIConnectionError) return "Không kết nối được tới máy chủ AI. Kiểm tra mạng.";

  if (e instanceof OpenAI.APIError) {
    const msg = e.message || "";
    if (/credit|balance|insufficient|quota/i.test(msg)) {
      return "Tài khoản hết credit. Nạp thêm ở trang billing của nhà cung cấp.";
    }
    if (/image|image_url|base64|media/i.test(msg)) return `Ảnh không hợp lệ: ${short(msg)}`;
    return `Máy chủ AI từ chối yêu cầu (${e.status}): ${short(msg)}`;
  }
  return "Không gọi được AI. Xem log của dev server để biết chi tiết.";
}
