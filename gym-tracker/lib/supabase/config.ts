/**
 * Cấu hình Supabase Auth.
 *
 * Khi CHƯA có 2 biến môi trường này, app chạy ở "chế độ chưa có đăng nhập":
 * proxy không chặn gì, `getCurrentUserId()` trả về user mặc định của seed.
 * Chế độ đó CHỈ dành cho lúc dev — `lib/user.ts` sẽ ném lỗi nếu chạy production mà thiếu key,
 * để không bao giờ deploy nhầm một app không có đăng nhập.
 *
 * Tên biến theo đúng tài liệu Supabase hiện tại: PUBLISHABLE_KEY (không phải ANON_KEY).
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

/** Dùng ở nơi chắc chắn đã cấu hình; ném lỗi rõ ràng thay vì để undefined chui sâu xuống dưới. */
export function requireSupabaseEnv(): { url: string; key: string } {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Xem .env.example.",
    );
  }
  return { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY };
}
