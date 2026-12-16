import type { Goal, Sex } from "@prisma/client";

// Ước tính calo — để người dùng KHÔNG phải tự biết "calo đốt cả ngày".
//
// Calo đốt/ngày ≈ BMR × mức vận động thường ngày + calo các buổi tập trong ngày
//   BMR (Mifflin-St Jeor): 10·kg + 6.25·cm − 5·tuổi + 5 (nam) / −161 (nữ)
//   Buổi tập sức mạnh: MET 5 × kg × giờ (thời gian buổi trừ phần cardio)
//   Cardio: kcal đã ghi → nếu không có: ~1 kcal × kg × km (chạy/đi bộ) → nếu không có km: MET 7 × kg × giờ
// Mục tiêu nạp = calo đốt + điều chỉnh theo mục tiêu tập.
// Đây là ƯỚC TÍNH (sai số ±10-15%) — luôn hiển thị kèm chữ "~" / "ước tính".

export const ACTIVITY_LEVELS = [
  { factor: 1.2, label: "Ít vận động", hint: "Ngồi văn phòng, đi lại ít" },
  { factor: 1.35, label: "Vận động vừa", hint: "Đi lại nhiều, đứng nhiều" },
  { factor: 1.5, label: "Vận động nhiều", hint: "Lao động chân tay" },
] as const;

export const GOAL_ADJUST: Record<Goal, { kcal: number; text: string }> = {
  BUILD_MUSCLE: { kcal: 250, text: "dư ~250 kcal để tăng cơ" },
  STRENGTH: { kcal: 200, text: "dư ~200 kcal để tăng sức mạnh" },
  LOSE_FAT: { kcal: -400, text: "thâm hụt ~400 kcal để giảm mỡ" },
  ENDURANCE: { kcal: 0, text: "cân bằng để giữ sức bền" },
  GENERAL_FITNESS: { kcal: 0, text: "cân bằng để giữ cân" },
};

export type EnergyProfile = {
  sex: Sex | null;
  birthYear: number | null;
  heightCm: number | null;
  activityFactor: number;
};

/** Thiếu thông tin nào để tính BMR (rỗng = đủ). */
export function missingForBmr(p: EnergyProfile, weightKg: number | null) {
  return [
    !p.sex && "giới tính",
    !p.birthYear && "năm sinh",
    !p.heightCm && "chiều cao",
    weightKg == null && "cân nặng",
  ].filter((x): x is string => !!x);
}

export function bmr(p: EnergyProfile, weightKg: number, year = new Date().getFullYear()) {
  if (!p.sex || !p.birthYear || !p.heightCm) return null;
  const age = year - p.birthYear;
  return Math.round(10 * weightKg + 6.25 * p.heightCm - 5 * age + (p.sex === "MALE" ? 5 : -161));
}

export type WorkoutForEnergy = {
  startedAt: Date | null;
  endedAt: Date | null;
  cardio: { durationSec: number | null; distanceM: number | null; caloriesBurned: number | null }[];
};

/** Calo 1 buổi tập (ước tính). Buổi chưa kết thúc → 0. */
export function workoutKcal(w: WorkoutForEnergy, weightKg: number) {
  if (!w.startedAt || !w.endedAt) return 0;
  const totalSec = Math.max(0, (w.endedAt.getTime() - w.startedAt.getTime()) / 1000);
  const cardioSec = w.cardio.reduce((t, c) => t + (c.durationSec ?? 0), 0);
  const strengthHours = Math.max(0, totalSec - cardioSec) / 3600;
  const strength = 5 * weightKg * strengthHours;
  const cardio = w.cardio.reduce((t, c) => {
    if (c.caloriesBurned != null) return t + c.caloriesBurned;
    if (c.distanceM) return t + 1.0 * weightKg * (c.distanceM / 1000);
    return t + 7 * weightKg * ((c.durationSec ?? 0) / 3600);
  }, 0);
  return Math.round(strength + cardio);
}

export type DayEnergy = {
  bmr: number;
  base: number; // BMR × mức vận động
  workout: number;
  burn: number; // tổng calo đốt ước tính
  target: number; // mục tiêu nạp
};

export function dayEnergy(p: EnergyProfile, weightKg: number, goal: Goal | null, workouts: WorkoutForEnergy[]): DayEnergy | null {
  const b = bmr(p, weightKg);
  if (b == null) return null;
  const base = Math.round(b * p.activityFactor);
  const workout = workouts.reduce((t, w) => t + workoutKcal(w, weightKg), 0);
  const burn = base + workout;
  return { bmr: b, base, workout, burn, target: Math.round((burn + (goal ? GOAL_ADJUST[goal].kcal : 0)) / 10) * 10 };
}
