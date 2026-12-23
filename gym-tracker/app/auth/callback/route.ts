import { NextResponse } from "next/server";
import { ensureUserRecord } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Google chuyển hướng về đây kèm `code` (luồng PKCE).
 * Đổi code lấy phiên, tạo bản ghi User, rồi đưa người dùng về trang họ định vào.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  // Chỉ nhận đường dẫn nội bộ — chặn chuyển hướng sang domain ngoài
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await ensureUserRecord();
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isDev = process.env.NODE_ENV === "development";
      const target = isDev || !forwardedHost ? `${origin}${safeNext}` : `https://${forwardedHost}${safeNext}`;
      return NextResponse.redirect(target);
    }
  }

  return NextResponse.redirect(`${origin}/auth/auth-code-error`);
}
