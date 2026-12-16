"use server";

import { EquipmentAccess, Goal, Level } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clonePlanFromTemplate } from "@/lib/plan";
import { matchTemplates, type OnboardingAnswers } from "@/lib/plan-match";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export type SuggestedPlan = {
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

const DAYS = [3, 4, 5, 6];
const MINUTES = [30, 45, 60, 90];

/** Server Action nhận dữ liệu từ client → luôn kiểm tra lại, không tin input. */
function validate(a: OnboardingAnswers): OnboardingAnswers {
  const ok =
    Object.values(Level).includes(a.level) &&
    Object.values(Goal).includes(a.goal) &&
    Object.values(EquipmentAccess).includes(a.equipmentAccess) &&
    DAYS.includes(a.daysPerWeek) &&
    MINUTES.includes(a.sessionMinutes);
  if (!ok) throw new Error("Câu trả lời onboarding không hợp lệ");
  return {
    level: a.level,
    goal: a.goal,
    equipmentAccess: a.equipmentAccess,
    daysPerWeek: a.daysPerWeek,
    sessionMinutes: a.sessionMinutes,
  };
}

/** Lưu câu trả lời vào User và trả về 2-3 template phù hợp (có thể rỗng). */
export async function suggestPlans(input: OnboardingAnswers): Promise<SuggestedPlan[]> {
  const answers = validate(input);

  const [, templates] = await Promise.all([
    prisma.user.update({ where: { id: CURRENT_USER_ID }, data: answers }),
    prisma.workoutPlanTemplate.findMany({
      include: {
        days: { orderBy: { dayOfWeek: "asc" }, include: { _count: { select: { exercises: true } } } },
      },
    }),
  ]);

  return matchTemplates(answers, templates).map(({ template: t, reasons }) => ({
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
  }));
}

/** Clone template thành plan active, đánh dấu đã onboarding, về Home. */
export async function choosePlan(templateSlug: string) {
  if (typeof templateSlug !== "string" || !templateSlug) throw new Error("Thiếu template");
  await clonePlanFromTemplate(templateSlug, CURRENT_USER_ID);
  await prisma.user.update({ where: { id: CURRENT_USER_ID }, data: { onboardingDone: true } });
  revalidatePath("/");
  redirect("/");
}
