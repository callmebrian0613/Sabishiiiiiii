import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { RenamePlan } from "@/components/plan/rename-plan";
import { MUSCLE_LABEL, WEEKDAY_FULL } from "@/lib/labels";
import { todayDayOfWeek } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Plan của tôi · Gym Tracker" };

// Roadmap bước 7 — xem cả tuần của plan đang dùng, vào từng ngày để sửa
export default function PlanPage() {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <PlanOverview />
      </Suspense>
    </main>
  );
}

async function PlanOverview() {
  await connection();
  const userId = await getCurrentUserId();
  const plan = await prisma.workoutPlan.findFirst({
    where: { userId, active: true },
    orderBy: { createdAt: "desc" },
    include: {
      planDays: {
        orderBy: { dayOfWeek: "asc" },
        include: { _count: { select: { exercises: true } } },
      },
    },
  });

  if (!plan) {
    return (
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-5">
        <h1 className="text-lg font-semibold text-gray-900">Chưa có plan</h1>
        <p className="text-sm text-gray-700">Chọn một plan mẫu, để app gợi ý, hoặc tự tạo plan riêng.</p>
        <Link href="/onboarding" className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white">
          Gợi ý plan cho tôi
        </Link>
        <Link href="/plan/new" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary">
          Tự tạo plan
        </Link>
      </section>
    );
  }

  const today = todayDayOfWeek();
  const trainingDays = plan.planDays.filter((d) => !d.restDay).length;

  return (
    <>
      <header className="space-y-1">
        <RenamePlan planId={plan.id} name={plan.name} />
        <p className="text-[13px] text-gray-600">
          {trainingDays} buổi/tuần{plan.fromTemplateId ? " · từ plan mẫu" : " · tự tạo"}
        </p>
      </header>

      <ul className="overflow-hidden rounded-lg border border-gray-100 bg-white">
        {plan.planDays.map((d) => {
          const isToday = d.dayOfWeek === today;
          return (
            <li key={d.id} className="border-b border-gray-100 last:border-b-0">
              <Link
                href={`/plan/day/${d.dayOfWeek}`}
                className={`flex min-h-16 items-center gap-3 px-4 py-3 active:bg-gray-50 ${isToday ? "bg-primary-0" : ""}`}
              >
                <div className="w-14 shrink-0">
                  <p className={`text-sm font-semibold ${isToday ? "text-primary" : "text-gray-900"}`}>
                    {WEEKDAY_FULL[d.dayOfWeek - 1]}
                  </p>
                  {isToday && <p className="text-[11px] font-medium text-primary">Hôm nay</p>}
                </div>
                <div className="min-w-0 flex-1">
                  {d.restDay ? (
                    <p className="text-sm text-gray-500">Nghỉ</p>
                  ) : (
                    <>
                      <p className="truncate text-sm font-medium text-gray-900">
                        {d.label ?? "Buổi tập"} <span className="font-normal text-gray-600">· {d._count.exercises} bài</span>
                      </p>
                      {d.muscleGroups.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {d.muscleGroups.slice(0, 4).map((m) => (
                            <Chip key={m}>{MUSCLE_LABEL[m]}</Chip>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-pending">Chưa có bài — chạm để thêm</p>
                      )}
                    </>
                  )}
                </div>
                <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col items-center">
        <Link href="/templates" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Đổi sang plan mẫu khác
        </Link>
        <Link href="/plan/new" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Tạo plan mới từ đầu
        </Link>
      </div>
    </>
  );
}
