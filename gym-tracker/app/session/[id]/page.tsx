import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { SessionLogger, type LoggerExercise } from "@/components/session/session-logger";
import { BackButton } from "@/components/back-button";
import { DeleteSessionButton } from "@/components/session/delete-session-button";
import { SessionNote } from "@/components/session/session-note";
import { formatCardio, formatDuration, formatPace } from "@/lib/format";
import { formatMinutes, formatVolume, sessionStats } from "@/lib/session-stats";
import { WEEKDAY_FULL, displayName } from "@/lib/labels";
import { resolveRestSec } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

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
  equipment: true,
  defaultRestSec: true,
} as const;

async function SessionView({ params }: { params: Params }) {
  const userId = await getCurrentUserId();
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
  if (!session || session.userId !== userId) notFound();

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
      session: { userId, id: { not: session.id }, endedAt: { not: null } },
    },
    orderBy: [{ session: { startedAt: "desc" } }, { setNumber: "asc" }],
    select: {
      libraryId: true,
      sessionId: true,
      weightKg: true,
      reps: true,
      durationSec: true,
      distanceM: true,
      avgHeartRate: true,
      caloriesBurned: true,
      incline: true,
      resistanceLevel: true,
    },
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
      {
        weightKg: s.weightKg,
        reps: s.reps,
        durationSec: s.durationSec,
        distanceM: s.distanceM,
        avgHeartRate: s.avgHeartRate,
        caloriesBurned: s.caloriesBurned,
        incline: s.incline,
        resistanceLevel: s.resistanceLevel,
      },
    ]);
  }

  const exercises: LoggerExercise[] = rows.map(({ lib, pe }) => {
    const isHold = !!pe?.targetDurationSec && !pe?.targetReps;
    return {
      slug: lib.slug,
      name: displayName(lib),
      image: lib.images[0] ?? null,
      mode: lib.kind === "CARDIO" ? "cardio" : isHold ? "hold" : "strength",
      equipment: lib.equipment,
      targetSets: pe?.targetSets ?? null,
      targetReps: pe?.targetReps ?? null,
      targetDurationSec: pe?.targetDurationSec ?? null,
      targetDistanceM: pe?.targetDistanceM ?? null,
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
          notes: s.notes,
          durationSec: s.durationSec,
          distanceM: s.distanceM,
          avgHeartRate: s.avgHeartRate,
          maxHeartRate: s.maxHeartRate,
          caloriesBurned: s.caloriesBurned,
          incline: s.incline,
          resistanceLevel: s.resistanceLevel,
        })),
      previous: previous.get(lib.id) ?? [],
    };
  });

  return (
    <SessionLogger
      sessionId={session.id}
      startedAt={(session.startedAt ?? session.createdAt).getTime()}
      title={title}
      note={session.notes}
      exercises={exercises}
    />
  );
}

// ---------------------------------------------------------------------------
// Xem lại buổi đã kết thúc (AC-8: replay) — thống kê + bảng từng set (kết quả, RPE, nghỉ thực tế)

type ReplaySet = {
  libraryId: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  durationSec: number | null;
  notes: string | null;
  distanceM: number | null;
  avgHeartRate: number | null;
  caloriesBurned: number | null;
  restSec: number | null;
};

type ReplaySession = {
  id: string;
  startedAt: Date | null;
  createdAt: Date;
  endedAt: Date | null;
  notes: string | null;
  sets: ReplaySet[];
};

const hhmm = (d: Date) => d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

function Summary({
  session,
  rows,
  title,
}: {
  session: ReplaySession;
  rows: { lib: { id: string; slug: string; name: string; nameVi: string | null; kind: string } }[];
  title: string;
}) {
  const cardioIds = new Set(rows.filter((r) => r.lib.kind === "CARDIO").map((r) => r.lib.id));
  const st = sessionStats({ ...session, sets: session.sets.map((s) => ({ ...s, cardio: cardioIds.has(s.libraryId) })) });
  const start = session.startedAt ?? session.createdAt;
  const done = rows.filter((r) => session.sets.some((s) => s.libraryId === r.lib.id));

  return (
    <div className="space-y-4">
      <BackButton fallback="/history" label="Lịch sử" />

      <header className="space-y-1 text-center">
        <Chip tone="success">✓ Hoàn thành</Chip>
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        <p className="text-[13px] text-gray-600">
          {start.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" })}
          {session.endedAt && ` · ${hhmm(start)}–${hhmm(session.endedAt)}`}
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Thời gian" value={st.minutes != null ? formatMinutes(st.minutes) : "—"} />
        {st.strengthSets > 0 && (
          <>
            <Stat label="Số set" value={String(st.strengthSets)} />
            <Stat label="Tổng khối lượng" value={formatVolume(st.volumeKg)} />
            <Stat label="Nghỉ trung bình" value={st.avgRestSec != null ? `${st.avgRestSec}s` : "—"} />
          </>
        )}
        {st.cardioSec > 0 && (
          <>
            <Stat label="Cardio" value={formatDuration(st.cardioSec)} />
            <Stat label="Quãng đường" value={st.cardioM ? `${+(st.cardioM / 1000).toFixed(2)} km` : "—"} />
            <Stat label="Pace TB" value={formatPace(st.cardioPace)} />
          </>
        )}
      </dl>

      <SessionNote sessionId={session.id} note={session.notes} />

      <ol className="space-y-3">
        {done.map(({ lib }) => {
          const sets = session.sets.filter((s) => s.libraryId === lib.id).sort((a, b) => a.setNumber - b.setNumber);
          const cardio = lib.kind === "CARDIO";
          return (
            <li key={lib.id} className="overflow-hidden rounded-lg border border-gray-100 bg-white">
              <Link href={`/exercise/${lib.slug}`} className="flex min-h-11 items-center justify-between px-4 py-2">
                <span className="truncate text-sm font-semibold text-gray-900">{displayName(lib)}</span>
                <span className="shrink-0 text-xs text-gray-500">{sets.length} {cardio ? "lần" : "set"}</span>
              </Link>
              {cardio ? (
                <ul className="border-t border-gray-100 px-4 py-2 text-[13px] text-gray-800">
                  {sets.map((s) => (
                    <li key={s.setNumber} className="py-1">
                      <span className="mr-2 text-gray-500">Lần {s.setNumber}</span>
                      {formatCardio(s)}
                    </li>
                  ))}
                </ul>
              ) : (
                <table className="w-full border-t border-gray-100 text-sm">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wide text-gray-500">
                      <th className="w-12 py-1.5 text-center font-medium">Set</th>
                      <th className="py-1.5 text-left font-medium">Kết quả</th>
                      <th className="w-12 py-1.5 text-center font-medium">RPE</th>
                      <th className="w-16 py-1.5 pr-4 text-right font-medium">Nghỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sets.map((s) => (
                      <tr key={s.setNumber} className="border-t border-gray-50">
                        <td className="py-2 text-center text-gray-500">{s.setNumber}</td>
                        <td className="py-2 font-medium tabular-nums text-gray-900">
                          {s.reps == null && s.durationSec != null
                            ? `${s.weightKg ? `${s.weightKg} kg × ` : ""}${s.durationSec}s`
                            : `${s.weightKg != null ? `${s.weightKg} kg × ` : ""}${s.reps ?? "—"} reps`}
                        </td>
                        <td className="py-2 text-center text-gray-600">{s.rpe ?? "—"}</td>
                        <td className="py-2 pr-4 text-right tabular-nums text-gray-600">
                          {s.restSec != null ? `${s.restSec}s` : "—"}
                        </td>
                      </tr>
                    ))}
                    {sets.some((s) => s.notes) &&
                      sets
                        .filter((s) => s.notes)
                        .map((s) => (
                          <tr key={`note-${s.setNumber}`}>
                            <td className="pb-2 text-center align-top text-[11px] text-gray-500">{s.setNumber}</td>
                            <td colSpan={3} className="pb-2 pr-4 text-[13px] leading-relaxed text-gray-700">
                              📝 {s.notes}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              )}
            </li>
          );
        })}
      </ol>

      <div className="space-y-2 pb-2">
        <Link
          href="/history"
          className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
        >
          Xem lịch sử tập
        </Link>
        <DeleteSessionButton sessionId={session.id} />
      </div>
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
