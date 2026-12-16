import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { BODY_GROUPS } from "@/lib/body-map";

const TOP_N = 6;
const LEVEL_RANK = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2 } as const;

export type PickerExercise = {
  slug: string;
  name: string;
  nameVi: string | null;
  level: keyof typeof LEVEL_RANK;
  image: string | null;
};

export type PickerGroup = { total: number; top: PickerExercise[] };

/** Key là MuscleGroup (body) hoặc "CARDIO" (theo kind, vì cardio của free-exercise-db có primaryMuscle khác). */
export type BodyPickerData = Record<string, PickerGroup>;

/**
 * Dữ liệu cho body picker: số bài + top bài gợi ý cho từng nhóm cơ.
 * Thứ tự gợi ý: bài có trong plan template (phổ biến) → level dễ → đa khớp → có ảnh → tên.
 * ~900 bài nên query 1 lần rồi xếp trong JS, rẻ hơn 13 query riêng.
 */
export async function getBodyPickerData(): Promise<BodyPickerData> {
  await connection();

  const [all, inTemplates] = await Promise.all([
    prisma.exerciseLibrary.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        nameVi: true,
        kind: true,
        primaryMuscle: true,
        level: true,
        mechanic: true,
        images: true,
      },
    }),
    prisma.templateExercise.findMany({ select: { libraryId: true }, distinct: ["libraryId"] }),
  ]);

  const popular = new Set(inTemplates.map((t) => t.libraryId));
  type Row = (typeof all)[number];

  const score = (e: Row) => [
    popular.has(e.id) ? 0 : 1,
    e.kind === "STRENGTH" || e.kind === "CARDIO" ? 0 : 1, // giãn cơ / plyo / strongman xếp sau
    LEVEL_RANK[e.level],
    e.mechanic === "COMPOUND" ? 0 : 1,
    e.images.length ? 0 : 1,
  ];
  const compare = (a: Row, b: Row) => {
    const sa = score(a);
    const sb = score(b);
    for (let i = 0; i < sa.length; i++) if (sa[i] !== sb[i]) return sa[i] - sb[i];
    return a.name.localeCompare(b.name);
  };
  const toGroup = (rows: Row[]): PickerGroup => ({
    total: rows.length,
    top: [...rows]
      .sort(compare)
      .slice(0, TOP_N)
      .map((e) => ({ slug: e.slug, name: e.name, nameVi: e.nameVi, level: e.level, image: e.images[0] ?? null })),
  });

  const data: BodyPickerData = {};
  for (const g of BODY_GROUPS) {
    // Cùng điều kiện với /library?muscle=X để "Xem tất cả N bài" khớp số
    data[g] = toGroup(all.filter((e) => e.primaryMuscle === g));
  }
  data.CARDIO = toGroup(all.filter((e) => e.kind === "CARDIO")); // khớp /library?kind=CARDIO
  return data;
}
