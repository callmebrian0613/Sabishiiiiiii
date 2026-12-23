import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { OnboardingWizard } from "@/components/onboarding/wizard";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Gợi ý plan · Gym Tracker" };

// AC-0: wizard 4 bước Level / Goal / Equipment / Schedule → gợi ý 2-3 template → clone thành plan
export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-2 px-4 pt-6">
      <h1 className="text-lg font-semibold text-gray-900">Tìm plan phù hợp</h1>
      <p className="pb-2 text-[13px] text-gray-600">Trả lời 4 câu hỏi ngắn, app sẽ gợi ý lịch tập cho bạn.</p>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <WizardWithUser />
      </Suspense>
    </main>
  );
}

async function WizardWithUser() {
  await connection();
  const userId = await getCurrentUserId();
  const [user, activePlans] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.workoutPlan.count({ where: { userId, active: true } }),
  ]);

  // Làm lại onboarding → điền sẵn câu trả lời cũ
  const initial = {
    level: user?.level ?? undefined,
    goal: user?.goal ?? undefined,
    equipmentAccess: user?.equipmentAccess ?? undefined,
    daysPerWeek: user?.daysPerWeek ?? undefined,
    sessionMinutes: user?.sessionMinutes ?? undefined,
  };

  return <OnboardingWizard initial={initial} hasActivePlan={activePlans > 0} />;
}
