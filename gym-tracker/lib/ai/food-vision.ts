import * as anthropic from "./providers/anthropic";
import * as openai from "./providers/openai";
import { userText, type FoodHint, type MediaType, type VisionOutcome } from "./schema";

// Nhận diện món ăn từ ảnh (AC-16).
//
// GIỚI HẠN THẬT SỰ CỦA CÁCH NÀY — nói rõ để không ai tưởng đây là cân tiểu ly:
//   • AI không thấy được lượng dầu mỡ và đường đã cho vào món. Tô phở nhiều mỡ gàu
//     và tô ít mỡ nhìn gần như nhau trên ảnh.
//   • AI không đo được khối lượng nếu trong ảnh không có vật tham chiếu. Chén cơm
//     đầy hay vơi có thể lệch nhau 30-40%.
// Vì vậy kết quả LUÔN đi vào form cho người dùng sửa trước khi lưu, không ghi thẳng,
// và mỗi món được đánh dấu `source: AI` để sau này nhìn lại biết số nào là máy đoán.
//
// HAI NHÀ CUNG CẤP, đổi bằng AI_PROVIDER trong .env — xem bảng trong .env.example.
// Prompt và schema (lib/ai/schema.ts) dùng chung, nên kết quả so sánh được với nhau.

export type { AiFoodItem, AiFoodResult, FoodHint, VisionOutcome } from "./schema";

const PROVIDERS = { anthropic, openai } as const;
export type ProviderId = keyof typeof PROVIDERS;
export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];

/**
 * Nhà cung cấp đang dùng.
 *
 * AI_PROVIDER đặt rồi thì theo đúng cái đó, KỂ CẢ khi nó chưa cấu hình xong — để
 * báo lỗi đúng chỗ thay vì lặng lẽ chạy sang bên kia rồi người dùng không hiểu
 * sao đổi biến mà chẳng có gì khác.
 *
 * Không đặt thì tự dò. Cả hai đều có thì ưu tiên OpenAI: trên máy dev, profile
 * `ant auth login` luôn tồn tại dù tài khoản không có credit API, nên dò theo
 * Anthropic trước sẽ chọn trúng cái hỏng.
 */
export function activeProvider(): ProviderId {
  const want = process.env.AI_PROVIDER?.trim().toLowerCase();
  // hasOwn chứ không phải `in`: `in` duyệt cả prototype chain, nên AI_PROVIDER="constructor"
  // (hay "toString", "valueOf") lọt qua rồi PROVIDERS[...] trả về hàm của Object.prototype → crash.
  if (want && Object.hasOwn(PROVIDERS, want)) return want as ProviderId;
  if (openai.isConfigured()) return "openai";
  if (anthropic.isConfigured()) return "anthropic";
  return "openai"; // chưa cấu hình gì — trả về mặc định để lấy câu báo thiếu cấu hình
}

/** Tên model sẽ gọi, của nhà cung cấp đang dùng. */
export function aiModel(): string {
  return PROVIDERS[activeProvider()].model();
}

/**
 * Có gọi được AI không? Chưa cấu hình thì ẩn nút chụp ảnh,
 * phần còn lại của app vẫn chạy bình thường.
 */
export function isAiConfigured() {
  return PROVIDERS[activeProvider()].isConfigured();
}

/**
 * Gửi ảnh lên AI, nhận về danh sách món + số liệu ước tính.
 * Không ghi gì vào database — việc đó do người dùng quyết định sau khi xem và sửa.
 */
export async function estimateFoodFromPhoto(
  base64: string,
  mediaType: MediaType,
  hint?: FoodHint,
): Promise<VisionOutcome> {
  const provider = PROVIDERS[activeProvider()];
  if (!provider.isConfigured()) return { ok: false, error: provider.missingConfig };
  return provider.estimate(base64, mediaType, userText(hint));
}
