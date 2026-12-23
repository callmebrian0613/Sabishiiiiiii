import type { TargetKind } from "@prisma/client";
import { mondayOfThisWeek } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { e1rm } from "@/lib/progress";
import { targetProgress, type TargetProgress } from "@/lib/targets";

export type TargetWithProgress = {
  id: string;
  kind: TargetKind;
  value: number;
  startValue: number | null;
  deadline: Date | null;
  createdAt: Date;
  exercise: { slug: string; name: string } | null;
  current: number | null;
  progress: TargetProgress;
};

/** Giá trị hiện tại của từng mục tiêu, lấy từ dữ liệu người dùng đã ghi. */
export async function getTargets(userId: string, now = new Date()): Promise<TargetWithProgress[]> {
  const targets = await prisma.target.findMany({
    where: { userId },
    orderBy: [{ achievedAt: "asc" }, { createdAt: "desc" }],
    include: { library: { select: { id: true, slug: true, name: true, nameVi: true } } },
  });
  if (targets.length === 0) return [];

  const needWeight = targets.some((t) => t.kind === "WEIGHT");
  const needSessions = targets.some((t) => t.kind === "SESSIONS_PER_WEEK");
  const liftIds = targets.filter((t) => t.kind === "LIFT" && t.libraryId).map((t) => t.libraryId!);

  const [latestWeight, sessionsThisWeek, liftSets] = await Promise.all([
    needWeight
      ? prisma.bodyMetric.findFirst({
          where: { userId, weightKg: { not: null } },
          orderBy: { date: "desc" },
          select: { weightKg: true },
        })
      : null,
    needSessions
      ? prisma.workoutSession.count({
          where: { userId, endedAt: { not: null }, date: { gte: mondayOfThisWeek(now) } },
        })
      : 0,
    liftIds.length
      ? prisma.sessionSet.findMany({
          where: {
            libraryId: { in: liftIds },
            weightKg: { not: null },
            reps: { not: null, lte: 12 }, // Epley chỉ đáng tin ở rep thấp — cùng quy tắc với lib/progress.ts
            session: { userId, endedAt: { not: null } },
          },
          select: { libraryId: true, weightKg: true, reps: true },
        })
      : [],
  ]);

  // 1RM ước tính tốt nhất của từng bài
  const bestLift = new Map<string, number>();
  for (const s of liftSets) {
    const v = e1rm(s.weightKg!, s.reps!);
    if (v > (bestLift.get(s.libraryId) ?? 0)) bestLift.set(s.libraryId, v);
  }

  return targets.map((t) => {
    const current =
      t.kind === "WEIGHT"
        ? (latestWeight?.weightKg ?? null)
        : t.kind === "SESSIONS_PER_WEEK"
          ? sessionsThisWeek
          : t.libraryId
            ? (bestLift.get(t.libraryId) ?? null)
            : null;

    return {
      id: t.id,
      kind: t.kind,
      value: t.value,
      startValue: t.startValue,
      deadline: t.deadline,
      createdAt: t.createdAt,
      exercise: t.library ? { slug: t.library.slug, name: t.library.nameVi ?? t.library.name } : null,
      current: current == null ? null : Math.round(current * 10) / 10,
      progress: targetProgress(
        { ...t, current, achievedAt: t.achievedAt, createdAt: t.createdAt },
        now,
      ),
    };
  });
}

/** Giá trị hiện tại để điền sẵn ô "mốc bắt đầu" khi đặt mục tiêu mới. */
export async function getCurrentForKind(userId: string, kind: TargetKind, librarySlug?: string) {
  if (kind === "WEIGHT") {
    const m = await prisma.bodyMetric.findFirst({
      where: { userId, weightKg: { not: null } },
      orderBy: { date: "desc" },
      select: { weightKg: true },
    });
    return m?.weightKg ?? null;
  }
  if (kind === "LIFT" && librarySlug) {
    const sets = await prisma.sessionSet.findMany({
      where: {
        exercise: { slug: librarySlug },
        weightKg: { not: null },
        reps: { not: null, lte: 12 },
        session: { userId, endedAt: { not: null } },
      },
      select: { weightKg: true, reps: true },
    });
    if (!sets.length) return null;
    return Math.round(Math.max(...sets.map((s) => e1rm(s.weightKg!, s.reps!))) * 10) / 10;
  }
  return null;
}
