import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmailPasswordForm } from "@/components/auth/email-password-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Đăng nhập · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-[480px] flex-col justify-center px-4">
      <div className="space-y-6 rounded-lg border border-gray-100 bg-white p-6">
        <div className="space-y-1 text-center">
          <span className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-primary-50 text-2xl" aria-hidden>
            🏋️
          </span>
          <h1 className="text-lg font-semibold text-gray-900">Gym Tracker</h1>
          <p className="text-[13px] text-gray-600">Đăng nhập để xem lịch tập và tiến độ của bạn.</p>
        </div>
        <Suspense fallback={<div className="h-12 animate-pulse rounded-md bg-gray-100" aria-hidden />}>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SignIn({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <div className="space-y-2 rounded-md bg-pending-bg p-3 text-[13px] text-pending">
        <p className="font-semibold">Chưa cấu hình đăng nhập</p>
        <p>
          Thiếu <code>NEXT_PUBLIC_SUPABASE_URL</code> và <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> trong{" "}
          <code>.env</code>. Lúc dev, app vẫn chạy bằng tài khoản mặc định nên bạn không cần trang này.
        </p>
      </div>
    );
  }

  // Đã đăng nhập rồi thì không cần ở lại trang này.
  // Nếu không gọi được Supabase thì vẫn hiện form — người dùng còn thấy được chỗ để thử lại.
  const supabase = await createClient();
  const claims = await supabase.auth
    .getClaims()
    .then((r) => r.data?.claims)
    .catch(() => null);
  if (claims) redirect("/");

  const raw = (await searchParams).next;
  const next = Array.isArray(raw) ? raw[0] : raw;
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return <EmailPasswordForm next={safeNext} />;
}
