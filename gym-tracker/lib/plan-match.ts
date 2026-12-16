import type { EquipmentAccess, Goal, Level } from "@prisma/client";

// Gợi ý template cho user mới (AC-0). Hàm thuần — không đụng DB — để dễ test.

export type OnboardingAnswers = {
  level: Level;
  goal: Goal;
  equipmentAccess: EquipmentAccess;
  daysPerWeek: number; // 3-6
  sessionMinutes: number; // 30/45/60/90
};

export type TemplateForMatch = {
  slug: string;
  level: Level;
  goal: Goal;
  equipmentAccess: EquipmentAccess;
  daysPerWeek: number;
  sessionMinutes: number;
  popularity: number;
};

export type Suggestion<T extends TemplateForMatch> = { template: T; score: number; reasons: string[] };

const LEVEL_RANK: Record<Level, number> = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 };

/** Dụng cụ user có → các loại template tập được. Có gym thì tập được cả bài ở nhà. */
const CAN_USE: Record<EquipmentAccess, EquipmentAccess[]> = {
  FULL_GYM: ["FULL_GYM", "HOME_WITH_WEIGHTS", "BODYWEIGHT_ONLY"],
  HOME_WITH_WEIGHTS: ["HOME_WITH_WEIGHTS", "BODYWEIGHT_ONLY"],
  BODYWEIGHT_ONLY: ["BODYWEIGHT_ONLY"],
};

/**
 * Điều kiện bắt buộc (loại template nếu sai):
 *  - Có đủ dụng cụ
 *  - Level template không cao hơn level user (người mới không nhận plan Intermediate)
 *  - Số buổi template ≤ số buổi user rảnh
 * Điểm cộng: đúng mục tiêu, đúng level, đủ buổi, vừa thời gian, phổ biến.
 */
export function matchTemplates<T extends TemplateForMatch>(a: OnboardingAnswers, templates: T[], limit = 3): Suggestion<T>[] {
  const out: Suggestion<T>[] = [];

  for (const t of templates) {
    if (!CAN_USE[a.equipmentAccess].includes(t.equipmentAccess)) continue;
    if (LEVEL_RANK[t.level] > LEVEL_RANK[a.level]) continue;
    if (t.daysPerWeek > a.daysPerWeek) continue;

    let score = 0;
    const reasons: string[] = [];

    if (t.goal === a.goal) {
      score += 40;
      reasons.push("Đúng mục tiêu");
    } else if (t.goal === "GENERAL_FITNESS" || a.goal === "GENERAL_FITNESS") {
      score += 15; // plan tổng quát vẫn hợp phần nào với mọi mục tiêu
    }

    // Có gym thì ưu tiên plan dùng gym, không đẩy plan tay không ở nhà lên đầu
    if (t.equipmentAccess === a.equipmentAccess) score += 15;

    if (t.level === a.level) {
      score += 20;
      reasons.push("Đúng level");
    }

    const dayGap = a.daysPerWeek - t.daysPerWeek; // ≥ 0
    score += 20 - dayGap * 7;
    if (dayGap === 0) reasons.push(`Đúng ${t.daysPerWeek} buổi/tuần`);

    if (t.sessionMinutes <= a.sessionMinutes) {
      score += 10;
      reasons.push(`Vừa ${a.sessionMinutes} phút/buổi`);
    } else {
      score -= Math.ceil((t.sessionMinutes - a.sessionMinutes) / 15) * 5; // dài hơn thời gian user có
    }

    score += t.popularity / 20; // tie-breaker: 0-5 điểm

    out.push({ template: t, score, reasons });
  }

  return out
    .sort((x, y) => y.score - x.score) // xếp theo điểm gốc, làm tròn sau
    .slice(0, limit)
    .map((s) => ({ ...s, score: Math.round(s.score) }));
}
