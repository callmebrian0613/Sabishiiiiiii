import type { MuscleGroup } from "@prisma/client";
import type { Muscle } from "react-body-highlighter";

// Map giữa nhóm cơ trong schema và vùng cơ (polygon) của react-body-highlighter.
// Khớp với MUSCLE_MAP trong prisma/seed.ts (vd adductors → QUADS, abductors → GLUTES).

type BodyGroup = Exclude<MuscleGroup, "FULL_BODY" | "CARDIO">;

export const GROUP_TO_PARTS: Record<BodyGroup, Muscle[]> = {
  CHEST: ["chest"],
  BACK: ["upper-back", "lower-back"],
  SHOULDERS: ["front-deltoids", "back-deltoids"],
  BICEPS: ["biceps"],
  TRICEPS: ["triceps"],
  QUADS: ["quadriceps", "adductor"],
  HAMSTRINGS: ["hamstring"],
  GLUTES: ["gluteal", "abductors"],
  CALVES: ["calves", "left-soleus", "right-soleus"],
  ABS: ["abs", "obliques"],
  FOREARMS: ["forearm"],
  TRAPS: ["trapezius", "neck"],
};

/** Mặt nhìn thấy rõ nhất của mỗi nhóm cơ — dùng để tự lật hình khi chọn từ chip. */
export const GROUP_VIEW: Record<BodyGroup, "anterior" | "posterior"> = {
  CHEST: "anterior",
  BACK: "posterior",
  SHOULDERS: "anterior",
  BICEPS: "anterior",
  TRICEPS: "posterior",
  QUADS: "anterior",
  HAMSTRINGS: "posterior",
  GLUTES: "posterior",
  CALVES: "posterior",
  ABS: "anterior",
  FOREARMS: "anterior",
  TRAPS: "posterior",
};

export const BODY_GROUPS = Object.keys(GROUP_TO_PARTS) as BodyGroup[];

const PART_TO_GROUP = new Map<Muscle, BodyGroup>(
  BODY_GROUPS.flatMap((g) => GROUP_TO_PARTS[g].map((p) => [p, g] as const)),
);

/** Vùng cơ được chạm → nhóm cơ; head / knees trả về undefined. */
export function groupForPart(part: Muscle): BodyGroup | undefined {
  return PART_TO_GROUP.get(part);
}
