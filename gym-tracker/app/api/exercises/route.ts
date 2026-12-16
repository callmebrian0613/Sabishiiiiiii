import type { NextRequest } from "next/server";
import { getLibraryPage, parseLibraryFilters, type ExerciseSearchItem } from "@/lib/exercises";

// GET /api/exercises?q=&muscle=&kind=&page= — dùng cho ô chọn bài khi sửa plan.
// Cùng bộ lọc với trang /library.
export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const { total, items, page, pageCount } = await getLibraryPage(parseLibraryFilters(sp));
  return Response.json({
    total,
    page,
    pageCount,
    items: items.map((e): ExerciseSearchItem => ({
      slug: e.slug,
      name: e.name,
      nameVi: e.nameVi,
      kind: e.kind,
      primaryMuscle: e.primaryMuscle,
      equipment: e.equipment,
      image: e.images[0] ?? null,
    })),
  });
}
