"use server";

import { EquipmentAccess, Goal, Level } from "@prisma/client";
import { matchTemplates, type OnboardingAnswers } from "@/lib/plan-match";
import { prisma } from "@/lib/prisma";
import { templateSummaryInclude, toPlanSummary, type PlanSummary } from "@/lib/templates";
import { getCurrentUserId } from "@/lib/user";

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
export async function suggestPlans(input: OnboardingAnswers): Promise<PlanSummary[]> {
  const answers = validate(input);

  const userId = await getCurrentUserId();

  const [, templates] = await Promise.all([
    prisma.user.update({ where: { id: userId }, data: answers }),
    prisma.workoutPlanTemplate.findMany({ include: templateSummaryInclude }),
  ]);

  return matchTemplates(answers, templates).map(({ template, reasons }) => toPlanSummary(template, reasons));
}
