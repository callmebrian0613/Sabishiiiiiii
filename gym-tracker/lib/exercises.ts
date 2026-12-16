import { Equipment, ExerciseKind, Level, Mechanic, MuscleGroup, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const PAGE_SIZE = 24;

export type LibraryFilters = {
  q?: string;
  muscle?: MuscleGroup;
  level?: Level;
  equipment?: Equipment;
  mechanic?: Mechanic;
  kind?: ExerciseKind;
  page: number;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function pickEnum<T extends string>(values: Record<string, T>, raw: string | string[] | undefined): T | undefined {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && (Object.values(values) as string[]).includes(v) ? (v as T) : undefined;
}

/** Đọc filter từ URL; giá trị không hợp lệ bị bỏ qua thay vì làm lỗi query. */
export function parseLibraryFilters(sp: RawSearchParams): LibraryFilters {
  const qRaw = Array.isArray(sp.q) ? sp.q[0] : sp.q;
  const pageRaw = Number(Array.isArray(sp.page) ? sp.page[0] : sp.page);
  return {
    q: qRaw?.trim() || undefined,
    muscle: pickEnum(MuscleGroup, sp.muscle),
    level: pickEnum(Level, sp.level),
    equipment: pickEnum(Equipment, sp.equipment),
    mechanic: pickEnum(Mechanic, sp.mechanic),
    kind: pickEnum(ExerciseKind, sp.kind),
    page: Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1,
  };
}

export async function getLibraryPage(f: LibraryFilters) {
  const where: Prisma.ExerciseLibraryWhereInput = {
    primaryMuscle: f.muscle,
    level: f.level,
    equipment: f.equipment,
    mechanic: f.mechanic,
    kind: f.kind,
    ...(f.q && {
      OR: [
        { name: { contains: f.q, mode: "insensitive" } },
        { nameVi: { contains: f.q, mode: "insensitive" } },
      ],
    }),
  };

  // Đếm trước để kẹp page: ?page=999 → trang cuối thay vì danh sách rỗng
  const total = await prisma.exerciseLibrary.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, pageCount);

  const items = await prisma.exerciseLibrary.findMany({
    where,
    orderBy: { name: "asc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    select: {
      slug: true,
      name: true,
      nameVi: true,
      kind: true,
      primaryMuscle: true,
      level: true,
      equipment: true,
      images: true,
    },
  });

  return { total, items, page, pageCount };
}

export type LibraryItem = Awaited<ReturnType<typeof getLibraryPage>>["items"][number];

/** 1 dòng kết quả của GET /api/exercises (ô chọn bài khi sửa plan). */
export type ExerciseSearchItem = {
  slug: string;
  name: string;
  nameVi: string | null;
  kind: ExerciseKind;
  primaryMuscle: MuscleGroup;
  equipment: Equipment;
  image: string | null;
};

/** Các giá trị filter thực sự có bài — để ẩn lựa chọn rỗng (vd nhóm cơ "Toàn thân" = 0 bài). */
export type LibraryFacets = {
  muscle: MuscleGroup[];
  equipment: Equipment[];
  kind: ExerciseKind[];
  level: Level[];
  mechanic: Mechanic[];
};

export async function getLibraryFacets(): Promise<LibraryFacets> {
  const [m, e, k, l, mech] = await Promise.all([
    prisma.exerciseLibrary.groupBy({ by: ["primaryMuscle"] }),
    prisma.exerciseLibrary.groupBy({ by: ["equipment"] }),
    prisma.exerciseLibrary.groupBy({ by: ["kind"] }),
    prisma.exerciseLibrary.groupBy({ by: ["level"] }),
    prisma.exerciseLibrary.groupBy({ by: ["mechanic"] }),
  ]);
  return {
    // Cardio lọc theo "Loại bài" (34 bài) thay vì nhóm cơ (chỉ 9 bài custom) → bỏ khỏi lưới nhóm cơ
    muscle: m.map((x) => x.primaryMuscle).filter((v) => v !== "CARDIO"),
    equipment: e.map((x) => x.equipment),
    kind: k.map((x) => x.kind),
    level: l.map((x) => x.level),
    mechanic: mech.map((x) => x.mechanic).filter((v): v is Mechanic => v != null),
  };
}

export function getExerciseBySlug(slug: string) {
  return prisma.exerciseLibrary.findUnique({ where: { slug } });
}
