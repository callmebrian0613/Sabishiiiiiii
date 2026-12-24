import { prisma } from "@/lib/prisma";
import type { DnaSet } from "@/lib/gym-dna";

/**
 * Lấy dữ liệu cho Gym DNA (AC-18).
 *
 * Chỉ lấy set TẠ đã hoàn thành trong buổi đã kết thúc. Bỏ cardio vì phân tích
 * dựa trên kg × rep. Giới hạn theo thời gian để truy vấn không phình theo năm tháng.
 */
export async function getDnaData(userId: string, windowWeeks = 12, now = new Date()) {
  const since = new Date(now.getTime() - windowWeeks * 7 * 86400000);

  const [rows, sleeps] = await Promise.all([
    prisma.sessionSet.findMany({
      where: {
        session: { userId, endedAt: { not: null }, date: { gte: since } },
        exercise: { kind: "STRENGTH" },
        weightKg: { not: null },
        reps: { not: null },
      },
      select: {
        sessionId: true,
        setNumber: true,
        weightKg: true,
        reps: true,
        restSec: true,
        rpe: true,
        session: { select: { date: true } },
        exercise: { select: { slug: true, name: true, nameVi: true } },
      },
      orderBy: [{ sessionId: "asc" }, { setNumber: "asc" }],
    }),
    prisma.sleepLog.findMany({
      where: { userId, date: { gte: since } },
      select: { date: true, minutes: true },
    }),
  ]);

  const sets: DnaSet[] = rows.map((r) => ({
    sessionId: r.sessionId,
    date: r.session.date,
    slug: r.exercise.slug,
    name: r.exercise.nameVi ?? r.exercise.name,
    setNumber: r.setNumber,
    weightKg: r.weightKg!,
    reps: r.reps!,
    restSec: r.restSec,
    rpe: r.rpe,
  }));

  const sleepByDate = new Map(sleeps.map((s) => [s.date.toISOString().slice(0, 10), s.minutes]));

  return { sets, sleepByDate };
}
