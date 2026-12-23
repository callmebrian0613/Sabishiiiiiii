import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { NewPlanForm } from "@/components/plan/new-plan-form";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Tự tạo plan · Gym Tracker" };

export default function NewPlanPage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-2">
      <BackButton fallback="/plan" label="Quay lại" />
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Tự tạo plan</h1>
        <p className="text-[13px] text-gray-600">Đặt tên và chọn ngày tập. Sau đó thêm bài cho từng ngày.</p>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <FormWithState />
      </Suspense>
    </main>
  );
}

async function FormWithState() {
  await connection();
  const userId = await getCurrentUserId();
  const active = await prisma.workoutPlan.count({ where: { userId, active: true } });
  return <NewPlanForm hasActivePlan={active > 0} />;
}
