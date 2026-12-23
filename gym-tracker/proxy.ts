import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 dùng `proxy.ts` (tên cũ `middleware.ts` đã bỏ).
 * ⚠️ Đặt sai tên file thì Next KHÔNG báo lỗi — chỉ là phiên không bao giờ được làm mới
 * và người dùng bị đăng xuất liên tục. File này phải nằm ngang hàng với thư mục `app`.
 */
export async function proxy(request: NextRequest) {
  // Chưa cấu hình Supabase (lúc dev, trước khi có key) → không chặn gì cả.
  if (!isSupabaseConfigured()) return NextResponse.next();
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
