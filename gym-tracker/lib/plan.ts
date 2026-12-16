import { prisma } from "@/lib/prisma";

/**
 * Thứ 2 của tuần hiện tại, dạng ngày thuần cho cột @db.Date.
 * Dựng bằng Date.UTC từ ngày/tháng/năm local — nếu dùng new Date() lúc 00:00 giờ VN (UTC+7)
 * thì Postgres lưu thành ngày hôm trước (Chủ nhật).
 */
export function mondayOfThisWeek(now = new Date()): Date {
  const offset = (now.getDay() + 6) % 7; // Mon=0 … Sun=6
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() - offset));
}

/** getDay() của JS (0=CN) → dayOfWeek trong DB (1=T2 … 7=CN). */
export function todayDayOfWeek(now = new Date()): number {
  return now.getDay() === 0 ? 7 : now.getDay();
}

/**
 * Clone template → WorkoutPlan active của user (tắt plan cũ).
 * Chạy trong transaction: nếu tạo plan mới lỗi thì plan cũ vẫn còn active.
 */
export async function clonePlanFromTemplate(templateSlug: string, userId: string) {
  const template = await prisma.workoutPlanTemplate.findUnique({
    where: { slug: templateSlug },
    include: { days: { include: { exercises: { orderBy: { orderIdx: "asc" } } } } },
  });
  if (!template) throw new Error(`Template not found: ${templateSlug}`);

  return prisma.$transaction(async (tx) => {
    await tx.workoutPlan.updateMany({ where: { userId, active: true }, data: { active: false } });

    return tx.workoutPlan.create({
      data: {
        userId,
        name: template.nameVi ?? template.name,
        weekStart: mondayOfThisWeek(),
        active: true,
        fromTemplateId: template.slug,
        planDays: {
          create: template.days.map((d) => ({
            dayOfWeek: d.dayOfWeek,
            muscleGroups: d.muscleGroups,
            restDay: d.restDay,
            label: d.label,
            exercises: {
              create: d.exercises.map((ex) => ({
                libraryId: ex.libraryId,
                orderIdx: ex.orderIdx,
                targetSets: ex.targetSets,
                targetReps: ex.targetReps,
                targetRestSec: ex.targetRestSec,
                targetDurationSec: ex.targetDurationSec,
                targetDistanceM: ex.targetDistanceM,
                notes: ex.notes,
              })),
            },
          })),
        },
      },
    });
  });
}
