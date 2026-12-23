/**
 * Id của người dùng đang đăng nhập.
 *
 * AC-10 đang làm dở: hiện tạm trả về user mặc định do `seed.ts` tạo.
 * Khi nối xong Supabase Auth, hàm này sẽ:
 *   - đọc phiên bằng `supabase.auth.getClaims()` (KHÔNG dùng getSession — cookie phiên giả mạo được)
 *   - chuyển hướng về /login nếu chưa đăng nhập
 * Mọi nơi khác không phải sửa lại, vì đã gọi qua hàm này.
 */
export const DEFAULT_USER_ID = "default-user";

export async function getCurrentUserId(): Promise<string> {
  return DEFAULT_USER_ID;
}
