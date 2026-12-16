// Home — bản đầu: CTA onboarding khi chưa có plan, có plan thì hiện lịch hôm nay.
// AC-1 đầy đủ (bắt đầu buổi tập, trạng thái đã log…) làm ở roadmap bước 8.
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { MUSCLE_LABEL, displayName } from "@/lib/labels";
import { todayDayOfWeek } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

const WEEKDAY_FULL = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

export default function Home() {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Today />
      </Suspense>
    </main>
  );
}

async function Today() {
  await connection();
  const now = new Date();
  const dow = todayDayOfWeek(now);
  const dateLabel = `${WEEKDAY_FULL[dow - 1]}, ${now.getDate()}/${now.getMonth() + 1}`;

  const plan = await prisma.workoutPlan.findFirst({
    where: { userId: CURRENT_USER_ID, active: true },
    orderBy: { createdAt: "desc" },
    include: {
      planDays: {
        where: { dayOfWeek: dow },
        include: {
          exercises: {
            orderBy: { orderIdx: "asc" },
            include: { library: { select: { slug: true, name: true, nameVi: true, images: true } } },
          },
        },
      },
    },
  });

  if (!plan) {
    return (
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-5">
        <p className="text-[13px] text-gray-600">{dateLabel}</p>
        <h1 className="text-lg font-semibold text-gray-900">Chưa có lịch tập</h1>
        <p className="text-sm text-gray-700">Trả lời 4 câu hỏi ngắn để nhận plan phù hợp với level và thời gian của bạn.</p>
        <Link
          href="/onboarding"
          className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
        >
          Gợi ý plan cho tôi
        </Link>
        <Link href="/library" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary">
          Xem thư viện bài tập
        </Link>
      </section>
    );
  }

  const day = plan.planDays[0];
  const isRest = !day || day.restDay;

  return (
    <>
      <header>
        <p className="text-[13px] text-gray-600">{plan.name}</p>
        <h1 className="text-lg font-semibold text-gray-900">Hôm nay — {dateLabel}</h1>
      </header>

      {isRest ? (
        <section className="space-y-1 rounded-lg border border-gray-100 bg-white p-6 text-center">
          <p className="text-2xl" aria-hidden>
            💤
          </p>
          <p className="text-sm font-semibold text-gray-900">Nghỉ ngơi</p>
          <p className="text-[13px] text-gray-600">Cơ bắp phát triển trong lúc nghỉ. Hẹn gặp buổi sau!</p>
        </section>
      ) : (
        <section className="rounded-lg border border-gray-100 bg-white">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-100 p-4">
            <h2 className="mr-1 text-sm font-semibold text-gray-900">{day.label ?? "Buổi tập"}</h2>
            {day.muscleGroups.map((m) => (
              <Chip key={m} tone="primary">
                {MUSCLE_LABEL[m]}
              </Chip>
            ))}
          </div>
          <ul className="divide-y divide-gray-100">
            {day.exercises.map((pe) => (
              <li key={pe.id}>
                <Link
                  href={`/exercise/${pe.library.slug}`}
                  className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-gray-50"
                >
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
                    {pe.library.images[0] && (
                      <Image src={pe.library.images[0]} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{displayName(pe.library)}</p>
                    <p className="text-xs text-gray-600">{target(pe)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/onboarding" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary">
        Đổi plan khác
      </Link>
    </>
  );
}

function target(pe: {
  targetSets: number | null;
  targetReps: string | null;
  targetDurationSec: number | null;
  targetRestSec: number | null;
}) {
  const parts: string[] = [];
  if (pe.targetSets && pe.targetReps) parts.push(`${pe.targetSets} × ${pe.targetReps}`);
  else if (pe.targetSets && pe.targetDurationSec) parts.push(`${pe.targetSets} × ${pe.targetDurationSec}s`);
  else if (pe.targetDurationSec) parts.push(`${Math.round(pe.targetDurationSec / 60)} phút`);
  if (pe.targetRestSec) parts.push(`nghỉ ${pe.targetRestSec}s`);
  return parts.join(" · ");
}
