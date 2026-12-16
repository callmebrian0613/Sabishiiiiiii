import type { EquipmentAccess, Goal, Level, Prisma } from "@prisma/client";

/** Dữ liệu 1 plan template để hiển thị (thẻ gợi ý ở onboarding, trang /templates). */
export type PlanSummary = {
  slug: string;
  name: string;
  description: string;
  level: Level;
  goal: Goal;
  equipmentAccess: EquipmentAccess;
  daysPerWeek: number;
  sessionMinutes: number;
  reasons: string[];
  days: { dayOfWeek: number; label: string | null; restDay: boolean; exerciseCount: number }[];
};

/** include cần cho toPlanSummary — dùng chung để 2 nơi query giống nhau. */
export const templateSummaryInclude = {
  days: { orderBy: { dayOfWeek: "asc" }, include: { _count: { select: { exercises: true } } } },
} satisfies Prisma.WorkoutPlanTemplateInclude;

type TemplateWithDays = Prisma.WorkoutPlanTemplateGetPayload<{ include: typeof templateSummaryInclude }>;

export function toPlanSummary(t: TemplateWithDays, reasons: string[] = []): PlanSummary {
  return {
    slug: t.slug,
    name: t.nameVi ?? t.name,
    description: t.descriptionVi ?? t.description,
    level: t.level,
    goal: t.goal,
    equipmentAccess: t.equipmentAccess,
    daysPerWeek: t.daysPerWeek,
    sessionMinutes: t.sessionMinutes,
    reasons,
    days: t.days.map((d) => ({
      dayOfWeek: d.dayOfWeek,
      label: d.label,
      restDay: d.restDay,
      exerciseCount: d._count.exercises,
    })),
  };
}
