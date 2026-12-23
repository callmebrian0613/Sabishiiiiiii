import type { MuscleGroup } from "@prisma/client";
import { todayDateOnly } from "@/lib/plan";
import { prisma } from "@/lib/prisma";

const DAY = 86400000;
/** Mốc tham khảo phổ biến: một nhóm cơ cần khoảng 48 giờ để hồi phục. Chỉ là ước lệ. */
const RECOVERY_DAYS = 2;
/** Dưới mức này thì nhắc nhẹ. Cùng ngưỡng với `sleepVerdict` trong lib/sleep.ts. */
const SHORT_SLEEP_MIN = 360;

export type RecoveryNote = {
  /** Nhóm cơ hôm nay định tập mà vừa tập gần đây */
  overlap: { group: MuscleGroup; daysAgo: number }[];
  /** Số phút ngủ đêm qua, null = chưa ghi */
  sleepMinutes: number | null;
  shortSleep: boolean;
};

/**
 * Nhắc hồi phục cho ngày hôm nay.
 *
 * Đây là gợi ý theo kinh nghiệm chung, KHÔNG phải lời khuyên y tế và không biết
 * tình trạng riêng của từng người. Vì vậy chỉ nêu dữ kiện ("chân mới tập hôm qua")
 * chứ không ra lệnh phải nghỉ.
 */
export async function getRecoveryNote(
  userId: string,
  todayGroups: MuscleGroup[],
  now = new Date(),
): Promise<RecoveryNote> {
  const today = todayDateOnly(now);
  const since = new Date(today.getTime() - RECOVERY_DAYS * DAY);

  const [recent, sleep] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId, endedAt: { not: null }, date: { gte: since, lt: today } },
      orderBy: { date: "desc" },
      select: { date: true, planDay: { select: { muscleGroups: true } } },
    }),
    prisma.sleepLog.findUnique({ where: { userId_date: { userId, date: today } } }),
  ]);

  // Nhóm cơ nào vừa tập, và cách đây mấy ngày (lấy lần gần nhất)
  const lastTrained = new Map<MuscleGroup, number>();
  for (const s of recent) {
    const daysAgo = Math.round((today.getTime() - s.date.getTime()) / DAY);
    for (const g of s.planDay?.muscleGroups ?? []) {
      if (!lastTrained.has(g) || daysAgo < lastTrained.get(g)!) lastTrained.set(g, daysAgo);
    }
  }

  const overlap = todayGroups
    .filter((g) => g !== "CARDIO" && lastTrained.has(g))
    .map((g) => ({ group: g, daysAgo: lastTrained.get(g)! }))
    .sort((a, b) => a.daysAgo - b.daysAgo);

  const sleepMinutes = sleep?.minutes ?? null;
  return { overlap, sleepMinutes, shortSleep: sleepMinutes != null && sleepMinutes < SHORT_SLEEP_MIN };
}
