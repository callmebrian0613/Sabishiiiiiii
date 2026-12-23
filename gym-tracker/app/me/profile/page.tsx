import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { BackButton } from "@/components/back-button";
import { ProfileForm } from "@/components/me/body-forms";
import { prisma } from "@/lib/prisma";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Hồ sơ · Gym Tracker" };

export default function ProfilePage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-3 px-4 pt-2">
      <BackButton fallback="/me" label="Tôi" />
      <h1 className="text-lg font-semibold text-gray-900">Hồ sơ</h1>
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  await connection();
  const userId = await getCurrentUserId();
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return (
    <>
      <ProfileForm
        sex={u.sex}
        birthYear={u.birthYear}
        heightCm={u.heightCm}
        activityFactor={u.activityFactor}
        startWeightKg={u.startWeightKg}
        defaultRestSec={u.defaultRestSec}
      />

      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">Tài khoản</h2>
        {isSupabaseConfigured() ? (
          <>
            <p className="text-[13px] text-gray-600">{u.email ?? "Đang đăng nhập"}</p>
            <form action={signOut}>
              <button className="min-h-11 w-full rounded-md border border-gray-200 text-sm font-medium text-danger">
                Đăng xuất
              </button>
            </form>
          </>
        ) : (
          <p className="text-[13px] text-gray-600">
            Chưa bật đăng nhập — app đang dùng tài khoản mặc định khi dev.
          </p>
        )}
      </section>
    </>
  );
}
