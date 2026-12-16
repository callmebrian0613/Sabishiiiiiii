import type { Equipment, EquipmentAccess, ExerciseKind, Goal, Level, Mechanic, MuscleGroup } from "@prisma/client";

// Nhãn tiếng Việt cho các enum trong schema — dùng chung cho filter, badge, detail.

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  CHEST: "Ngực",
  BACK: "Lưng",
  SHOULDERS: "Vai",
  BICEPS: "Tay trước",
  TRICEPS: "Tay sau",
  QUADS: "Đùi trước",
  HAMSTRINGS: "Đùi sau",
  GLUTES: "Mông",
  CALVES: "Bắp chân",
  ABS: "Bụng",
  FOREARMS: "Cẳng tay",
  TRAPS: "Cầu vai",
  FULL_BODY: "Toàn thân",
  CARDIO: "Cardio",
};

export const LEVEL_LABEL: Record<Level, string> = {
  BEGINNER: "Người mới",
  INTERMEDIATE: "Trung bình",
  ADVANCED: "Nâng cao",
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  BARBELL: "Thanh đòn",
  DUMBBELL: "Tạ đơn",
  MACHINE: "Máy",
  CABLE: "Cáp",
  BODYWEIGHT: "Tay không",
  KETTLEBELL: "Tạ ấm",
  BAND: "Dây kháng lực",
  TREADMILL: "Máy chạy bộ",
  STATIONARY_BIKE: "Xe đạp tập",
  ELLIPTICAL: "Máy elliptical",
  ROWING_MACHINE: "Máy chèo thuyền",
  STAIR_CLIMBER: "Máy leo cầu thang",
  JUMP_ROPE: "Dây nhảy",
  OUTDOOR: "Ngoài trời",
  OTHER: "Khác",
};

export const MECHANIC_LABEL: Record<Mechanic, string> = {
  COMPOUND: "Đa khớp",
  ISOLATION: "Đơn khớp",
};

export const KIND_LABEL: Record<ExerciseKind, string> = {
  STRENGTH: "Sức mạnh",
  CARDIO: "Cardio",
  STRETCHING: "Giãn cơ",
  PLYOMETRIC: "Bật nhảy",
  STRONGMAN: "Strongman",
};

export const GOAL_LABEL: Record<Goal, string> = {
  BUILD_MUSCLE: "Tăng cơ",
  LOSE_FAT: "Giảm mỡ",
  STRENGTH: "Tăng sức mạnh",
  ENDURANCE: "Tăng sức bền",
  GENERAL_FITNESS: "Khỏe tổng quát",
};

export const EQUIPMENT_ACCESS_LABEL: Record<EquipmentAccess, string> = {
  FULL_GYM: "Phòng gym",
  HOME_WITH_WEIGHTS: "Ở nhà, có tạ",
  BODYWEIGHT_ONLY: "Tay không",
};

/** Index = dayOfWeek - 1 (DB: 1=T2 … 7=CN). */
export const WEEKDAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
export const WEEKDAY_FULL = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];

/** Tên hiển thị: ưu tiên tên tiếng Việt nếu có. */
export function displayName(ex: { name: string; nameVi: string | null }) {
  return ex.nameVi ?? ex.name;
}
