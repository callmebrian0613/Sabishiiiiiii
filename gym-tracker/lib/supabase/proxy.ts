import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { requireSupabaseEnv } from "@/lib/supabase/config";

/** Đường dẫn vào được khi chưa đăng nhập. */
const PUBLIC_PREFIXES = ["/login", "/auth"];

/**
 * Làm mới token của phiên đăng nhập và chặn người chưa đăng nhập.
 *
 * Theo tài liệu Supabase:
 *  - KHÔNG chèn bất kỳ code nào giữa `createServerClient` và `getClaims()` —
 *    sai chỗ này làm người dùng bị đăng xuất ngẫu nhiên.
 *  - Phải trả về đúng `supabaseResponse`. Nếu tạo response khác thì phải copy cookie sang,
 *    không thì request sau sẽ mất phiên.
 *  - Dùng `getClaims()` (có xác minh chữ ký), KHÔNG dùng `getSession()` — cookie phiên giả mạo được.
 */
export async function updateSession(request: NextRequest) {
  const { url, key } = requireSupabaseEnv();
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  // Không gọi được Supabase (mạng lỗi / dịch vụ gián đoạn) → coi như chưa đăng nhập.
  // Hỏng theo hướng ĐÓNG: thà bắt đăng nhập lại còn hơn cho vào khi không xác minh được phiên.
  const claims = await supabase.auth
    .getClaims()
    .then((r) => r.data?.claims)
    .catch(() => null);

  if (!claims) {
    const path = request.nextUrl.pathname;
    if (!PUBLIC_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      // Nhớ trang đang muốn vào để đăng nhập xong quay lại đúng chỗ
      if (path !== "/") redirectUrl.searchParams.set("next", path + request.nextUrl.search);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return supabaseResponse;
}
