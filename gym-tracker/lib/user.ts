import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

/** User do `seed.ts` tạo, chỉ dùng khi chưa cấu hình đăng nhập (lúc dev). */
export const DEFAULT_USER_ID = "default-user";

/**
 * Id của người dùng đang đăng nhập.
 *
 * - Đã cấu hình Supabase → lấy `sub` từ phiên, chưa đăng nhập thì chuyển về /login.
 * - Chưa cấu hình → trả về user mặc định, NHƯNG ném lỗi nếu đang chạy production,
 *   để không bao giờ deploy nhầm một app ai vào cũng xem được dữ liệu người khác.
 */
export async function getCurrentUserId(): Promise<string> {
  // Dữ liệu người dùng luôn phụ thuộc request → dừng prerender ngay tại đây.
  // Bỏ dòng này thì `next build` sẽ chạy vào nhánh lỗi bên dưới (lúc build NODE_ENV = production),
  // hoặc tệ hơn: nướng dữ liệu của user mặc định vào HTML tĩnh.
  await connection();

  if (!isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Chưa cấu hình Supabase Auth: thiếu NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
          "Không chạy production khi chưa có đăng nhập — mọi người sẽ dùng chung một tài khoản.",
      );
    }
    return DEFAULT_USER_ID;
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (typeof sub !== "string" || !sub) redirect("/login");
  return sub;
}
