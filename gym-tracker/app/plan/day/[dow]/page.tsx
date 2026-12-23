import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { DaySettings } from "@/components/plan/day-settings";
import { AddExerciseButton } from "@/components/plan/exercise-picker";
import { ExerciseRow, type PlanExerciseItem } from "@/components/plan/exercise-row";
import { WEEKDAY_FULL, WEEKDAY_SHORT } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Sửa ngày tập · Gym Tracker" };

type Params = Promise<{ dow: string }>;

export default function PlanDayPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-2">
      <BackButton fallback="/plan" label="Cả tuần" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <DayEditor params={params} />
      </Suspense>
    </main>
  );
}

async function DayEditor({ params }: { params: Params }) {
  const dow = Number((await params).dow);
  if (!Number.isInteger(dow) || dow < 1 || dow > 7) notFound();

  const userId = await getCurrentUserId();
  const plan = await prisma.workoutPlan.findFirst({
    where: { userId, active: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      planDays: {
        where: { dayOfWeek: dow },
        include: {
          exercises: {
            orderBy: { orderIdx: "asc" },
            include: { library: { select: { slug: true, name: true, nameVi: true, kind: true, images: true } } },
          },
        },
      },
    },
  });
  if (!plan) redirect("/plan");

  const day = plan.planDays[0];
  if (!day) notFound(); // plan cũ thiếu ngày — không xảy ra với plan tạo từ app

  const items: PlanExerciseItem[] = day.exercises.map((e) => ({
    id: e.id,
    targetSets: e.targetSets,
    targetReps: e.targetReps,
    targetDurationSec: e.targetDurationSec,
    targetDistanceM: e.targetDistanceM,
    targetRestSec: e.targetRestSec,
    library: { slug: e.library.slug, name: e.library.name, nameVi: e.library.nameVi, kind: e.library.kind, image: e.library.images[0] ?? null },
  }));

  const dayName = WEEKDAY_FULL[dow - 1];

  return (
    <div className="space-y-4">
      {/* Chuyển nhanh giữa các ngày */}
      <nav aria-label="Ngày trong tuần" className="grid grid-cols-7 gap-1">
        {WEEKDAY_SHORT.map((d, i) => (
          <Link
            key={d}
            href={`/plan/day/${i + 1}`}
            replace
            aria-current={i + 1 === dow ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-md text-sm font-medium ${
              i + 1 === dow ? "bg-primary text-white" : "bg-white text-gray-700 border border-gray-100"
            }`}
          >
            {d}
          </Link>
        ))}
      </nav>

      <h1 className="text-lg font-semibold text-gray-900">{dayName}</h1>

      {/* key: reset form khi đổi ngày */}
      <DaySettings key={day.id} planDayId={day.id} label={day.label} restDay={day.restDay} />

      {day.restDay && items.length > 0 && (
        <p className="rounded-md bg-info-bg px-3 py-2 text-[13px] text-info">
          Đang là ngày nghỉ — {items.length} bài bên dưới sẽ không hiện trên Home cho tới khi tắt ngày nghỉ.
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-900">
          Bài tập <span className="font-normal text-gray-600">· {items.length}</span>
        </h2>
        {items.length > 0 ? (
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100">
            {items.map((it, i) => (
              <ExerciseRow key={it.id} item={it} isFirst={i === 0} isLast={i === items.length - 1} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
            Chưa có bài nào. Thêm bài từ thư viện bên dưới.
          </p>
        )}
        <AddExerciseButton planDayId={day.id} dayName={dayName} />
      </section>
    </div>
  );
}
