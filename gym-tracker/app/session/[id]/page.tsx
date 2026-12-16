import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { SessionLogger, type LoggerExercise } from "@/components/session/session-logger";
import { WEEKDAY_FULL, displayName } from "@/lib/labels";
import { resolveRestSec } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Buổi tập · Gym Tracker" };

type Params = Promise<{ id: string }>;

// AC-6: ghi buổi tập STRENGTH + đồng hồ nghỉ. Buổi đã kết thúc → trang tổng kết.
export default function SessionPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-[480px] px-4 pt-4">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <SessionView params={params} />
      </Suspense>
    </main>
  );
}

const libSelect = {
  id: true,
  slug: true,
  name: true,
  nameVi: true,
  kind: true,
  images: true,
  defaultRestSec: true,
} as const;

async function SessionView({ params }: { params: Params }) {
  const { id } = await params;
  const session = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      user: { select: { defaultRestSec: true } },
      planDay: {
        include: { exercises: { orderBy: { orderIdx: "asc" }, include: { library: { select: libSelect } } } },
      },
      sets: { orderBy: [{ completedAt: "asc" }], include: { exercise: { select: libSelect } } },
    },
  });
  if (!session || session.userId !== CURRENT_USER_ID) notFound();

  // Danh sách bài: theo plan, cộng thêm bài đã ghi nhưng không (còn) trong plan
  type Lib = (typeof session.sets)[number]["exercise"];
  const planned = session.planDay?.exercises ?? [];
  const rows: { lib: Lib; pe: (typeof planned)[number] | null }[] = planned.map((pe) => ({ lib: pe.library, pe }));
  for (const s of session.sets) {
    if (!rows.some((r) => r.lib.id === s.exercise.id)) rows.push({ lib: s.exercise, pe: null });
  }

  const title = session.planDay?.label ?? `Buổi tập ${WEEKDAY_FULL[(session.date.getUTCDay() + 6) % 7]}`;

  if (session.endedAt) return <Summary session={session} rows={rows} title={title} />;

  // Kết quả lần trước của từng bài: các set của buổi gần nhất đã kết thúc có bài đó
  const prevSets = await prisma.sessionSet.findMany({
    where: {
      libraryId: { in: rows.map((r) => r.lib.id) },
      session: { userId: CURRENT_USER_ID, id: { not: session.id }, endedAt: { not: null } },
    },
    orderBy: [{ session: { startedAt: "desc" } }, { setNumber: "asc" }],
    select: { libraryId: true, sessionId: true, weightKg: true, reps: true, durationSec: true },
    take: 500,
  });
  const previous = new Map<string, LoggerExercise["previous"]>();
  const prevSession = new Map<string, string>();
  for (const s of prevSets) {
    const sid = prevSession.get(s.libraryId) ?? s.sessionId;
    prevSession.set(s.libraryId, sid);
    if (s.sessionId !== sid) continue;
    previous.set(s.libraryId, [
      ...(previous.get(s.libraryId) ?? []),
      { weightKg: s.weightKg, reps: s.reps, durationSec: s.durationSec },
    ]);
  }

  const exercises: LoggerExercise[] = rows.map(({ lib, pe }) => {
    const isHold = !!pe?.targetDurationSec && !pe?.targetReps;
    return {
      slug: lib.slug,
      name: displayName(lib),
      image: lib.images[0] ?? null,
      mode: lib.kind === "CARDIO" ? "cardio" : isHold ? "hold" : "strength",
      targetSets: pe?.targetSets ?? null,
      targetReps: pe?.targetReps ?? null,
      targetDurationSec: pe?.targetDurationSec ?? null,
      targetRestSec: pe?.targetRestSec ?? null,
      restSec: resolveRestSec(pe?.targetRestSec, lib.defaultRestSec, session.user.defaultRestSec),
      sets: session.sets
        .filter((s) => s.libraryId === lib.id)
        .sort((a, b) => a.setNumber - b.setNumber)
        .map((s) => ({
          id: s.id,
          setNumber: s.setNumber,
          weightKg: s.weightKg,
          reps: s.reps,
          rpe: s.rpe,
          durationSec: s.durationSec,
        })),
      previous: previous.get(lib.id) ?? [],
    };
  });

  return (
    <SessionLogger
      sessionId={session.id}
      startedAt={(session.startedAt ?? session.createdAt).getTime()}
      title={title}
      exercises={exercises}
    />
  );
}

// ---------------------------------------------------------------------------

type SessionWithSets = {
  startedAt: Date | null;
  createdAt: Date;
  endedAt: Date | null;
  sets: { libraryId: string; setNumber: number; weightKg: number | null; reps: number | null; durationSec: number | null; restSec: number | null; rpe: number | null }[];
};

function Summary({
  session,
  rows,
  title,
}: {
  session: SessionWithSets;
  rows: { lib: { id: string; slug: string; name: string; nameVi: string | null } }[];
  title: string;
}) {
  const start = session.startedAt ?? session.createdAt;
  const minutes = Math.max(1, Math.round(((session.endedAt ?? start).getTime() - start.getTime()) / 60000));
  const volume = session.sets.reduce((v, s) => v + (s.weightKg ?? 0) * (s.reps ?? 0), 0);
  const rests = session.sets.map((s) => s.restSec).filter((r): r is number => r != null);
  const avgRest = rests.length ? Math.round(rests.reduce((a, b) => a + b, 0) / rests.length) : null;
  const done = rows.filter((r) => session.sets.some((s) => s.libraryId === r.lib.id));

  return (
    <div className="space-y-4">
      <header className="space-y-1 text-center">
        <Chip tone="success">✓ Hoàn thành</Chip>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        <p className="text-[13px] text-gray-600">
          {start.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" })}
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Thời gian" value={`${minutes} phút`} />
        <Stat label="Số set" value={String(session.sets.length)} />
        <Stat label="Tổng khối lượng" value={volume ? `${Math.round(volume).toLocaleString("vi-VN")} kg` : "—"} />
        <Stat label="Nghỉ trung bình" value={avgRest != null ? `${avgRest}s` : "—"} />
      </dl>

      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-white">
        {done.map(({ lib }) => {
          const sets = session.sets.filter((s) => s.libraryId === lib.id).sort((a, b) => a.setNumber - b.setNumber);
          return (
            <li key={lib.id} className="px-4 py-3">
              <p className="text-sm font-semibold text-gray-900">{displayName(lib)}</p>
              <p className="mt-0.5 text-[13px] text-gray-700">
                {sets
                  .map((s) =>
                    s.reps == null && s.durationSec != null
                      ? `${s.weightKg ? `${s.weightKg}kg × ` : ""}${s.durationSec}s`
                      : `${s.weightKg != null ? `${s.weightKg}kg × ` : ""}${s.reps}`,
                  )
                  .join(" · ")}
              </p>
            </li>
          );
        })}
      </ul>

      <Link
        href="/"
        className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
      >
        Về trang chủ
      </Link>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3">
      <dt className="text-[13px] text-gray-600">{label}</dt>
      <dd className="text-lg font-semibold text-gray-900">{value}</dd>
    </div>
  );
}
