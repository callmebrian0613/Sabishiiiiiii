import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { ProfileForm } from "@/components/me/body-forms";
import { prisma } from "@/lib/prisma";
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
    <ProfileForm
      sex={u.sex}
      birthYear={u.birthYear}
      heightCm={u.heightCm}
      activityFactor={u.activityFactor}
      startWeightKg={u.startWeightKg}
      defaultRestSec={u.defaultRestSec}
    />
  );
}
