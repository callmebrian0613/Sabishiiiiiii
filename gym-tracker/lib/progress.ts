import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

// Tiến độ (roadmap bước 13) — tính từ các buổi ĐÃ KẾT THÚC.
//
// Chỉ số sức mạnh: 1RM ước tính theo Epley = kg × (1 + reps/30), lấy set tốt nhất mỗi buổi.
// Chỉ tính set ≤ 12 reps (Epley sai nhiều khi rep cao). Bài không có tạ (pull-up…) → chỉ số = reps cao nhất.

export type Period = "4w" | "12w" | "all";
export const PERIODS: { key: Period; label: string; days: number | null }[] = [
  { key: "4w", label: "4 tuần", days: 28 },
  { key: "12w", label: "12 tuần", days: 84 },
  { key: "all", label: "Từ đầu", days: null },
];

const DAY = 86400000;
export const e1rm = (kg: number, reps: number) => kg * (1 + reps / 30);
const r1 = (v: number) => Math.round(v * 10) / 10;

export type SessionPoint = {
  sessionId: string;
  date: string; // YYYY-MM-DD
  value: number; // 1RM ước tính (kg) hoặc reps cao nhất
  bestSet: string; // "80kg × 5" | "12 reps"
  maxKg: number | null;
  volumeKg: number;
};

export type ExerciseProgress = {
  slug: string;
  name: string;
  metric: "e1rm" | "reps";
  sessions: number; // số buổi trong khoảng
  first: SessionPoint; // buổi đầu trong khoảng
  latest: SessionPoint;
  best: SessionPoint;
  spark: number[]; // tối đa 12 điểm gần nhất (trong khoảng)
};

export type PrEvent = { slug: string; name: string; date: string; kg: number; reps: number; previousKg: number };

type Row = {
  id: string;
  date: Date;
  sets: {
    weightKg: number | null;
    reps: number | null;
    exercise: { id: string; slug: string; name: string; nameVi: string | null; kind: string };
  }[];
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Gom 1 bài trong 1 buổi thành 1 điểm. null nếu không có set tính được. */
function pointOf(s: Row, sets: Row["sets"]): (SessionPoint & { metric: "e1rm" | "reps" }) | null {
  const weighted = sets.filter((x) => x.weightKg && x.reps && x.reps <= 12);
  const volumeKg = sets.reduce((v, x) => v + (x.weightKg ?? 0) * (x.reps ?? 0), 0);
  if (weighted.length) {
    const best = weighted.reduce((a, b) => (e1rm(b.weightKg!, b.reps!) > e1rm(a.weightKg!, a.reps!) ? b : a));
    return {
      metric: "e1rm",
      sessionId: s.id,
      date: iso(s.date),
      value: r1(e1rm(best.weightKg!, best.reps!)),
      bestSet: `${best.weightKg}kg × ${best.reps}`,
      maxKg: Math.max(...sets.map((x) => x.weightKg ?? 0)),
      volumeKg,
    };
  }
  const reps = sets.filter((x) => x.reps != null && !x.weightKg);
  if (!reps.length) return null;
  const top = Math.max(...reps.map((x) => x.reps!));
  return { metric: "reps", sessionId: s.id, date: iso(s.date), value: top, bestSet: `${top} reps`, maxKg: null, volumeKg };
}

async function loadSessions(since: Date | null): Promise<Row[]> {
  const userId = await getCurrentUserId();
  return prisma.workoutSession.findMany({
    where: { userId, endedAt: { not: null }, ...(since && { date: { gte: since } }) },
    orderBy: [{ date: "asc" }, { startedAt: "asc" }],
    select: {
      id: true,
      date: true,
      sets: {
        where: { exercise: { kind: { not: "CARDIO" } } },
        select: {
          weightKg: true,
          reps: true,
          exercise: { select: { id: true, slug: true, name: true, nameVi: true, kind: true } },
        },
      },
    },
  });
}

/** Chuỗi điểm theo buổi cho 1 bài (toàn bộ lịch sử) — trang chi tiết. */
export async function getExerciseSeries(slug: string) {
  const lib = await prisma.exerciseLibrary.findUnique({ where: { slug }, select: { id: true, slug: true, name: true, nameVi: true, kind: true } });
  if (!lib) return null;
  const userId = await getCurrentUserId();
  const rows = await prisma.workoutSession.findMany({
    where: { userId, endedAt: { not: null }, sets: { some: { libraryId: lib.id } } },
    orderBy: [{ date: "asc" }, { startedAt: "asc" }],
    select: {
      id: true,
      date: true,
      sets: {
        where: { libraryId: lib.id },
        orderBy: { setNumber: "asc" },
        select: { weightKg: true, reps: true, exercise: { select: { id: true, slug: true, name: true, nameVi: true, kind: true } } },
      },
    },
  });
  const points = rows.map((r) => pointOf(r, r.sets)).filter((p): p is NonNullable<typeof p> => !!p);
  return { lib, points, metric: points.some((p) => p.metric === "e1rm") ? ("e1rm" as const) : ("reps" as const) };
}

/** Mốc thời gian theo ngày UTC hôm nay. */
export function periodStart(period: Period, now = new Date()): Date | null {
  const days = PERIODS.find((p) => p.key === period)!.days;
  if (days == null) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(today - (days - 1) * DAY);
}

export async function getProgress(period: Period) {
  const now = new Date();
  const start = periodStart(period, now);
  const days = PERIODS.find((p) => p.key === period)!.days;
  const prevStart = start && days ? new Date(start.getTime() - days * DAY) : null;

  // Tải toàn bộ lịch sử (cần cho PR: so với mọi lần trước, kể cả trước khoảng đang xem)
  const all = await loadSessions(null);
  const inRange = start ? all.filter((s) => s.date >= start) : all;
  const prevRange = prevStart && start ? all.filter((s) => s.date >= prevStart && s.date < start) : [];

  const volume = (rows: Row[]) => rows.reduce((t, s) => t + s.sets.reduce((v, x) => v + (x.weightKg ?? 0) * (x.reps ?? 0), 0), 0);

  // --- Từng bài ---
  const byEx = new Map<string, { name: string; points: (SessionPoint & { metric: "e1rm" | "reps" })[] }>();
  for (const s of inRange) {
    const groups = new Map<string, Row["sets"]>();
    for (const x of s.sets) groups.set(x.exercise.slug, [...(groups.get(x.exercise.slug) ?? []), x]);
    for (const [slug, sets] of groups) {
      const p = pointOf(s, sets);
      if (!p) continue;
      const name = sets[0].exercise.nameVi ?? sets[0].exercise.name;
      byEx.set(slug, { name, points: [...(byEx.get(slug)?.points ?? []), p] });
    }
  }
  const exercises: ExerciseProgress[] = [...byEx]
    .map(([slug, { name, points }]) => {
      // Bài có cả set có tạ và không tạ → ưu tiên chỉ số 1RM
      const metric = points.some((p) => p.metric === "e1rm") ? "e1rm" : "reps";
      const pts = points.filter((p) => p.metric === metric);
      return {
        slug,
        name,
        metric,
        sessions: pts.length,
        first: pts[0],
        latest: pts.at(-1)!,
        best: pts.reduce((a, b) => (b.value > a.value ? b : a)),
        spark: pts.slice(-12).map((p) => p.value),
      } satisfies ExerciseProgress;
    })
    .filter((e) => e.first)
    .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name));

  // --- Kỷ lục mức tạ: nặng hơn MỌI lần trước của bài đó (lần đầu tiên không tính là kỷ lục) ---
  const prs: PrEvent[] = [];
  const bestKg = new Map<string, number>();
  for (const s of all) {
    const top = new Map<string, { kg: number; reps: number; name: string }>();
    for (const x of s.sets) {
      if (!x.weightKg || !x.reps) continue;
      const cur = top.get(x.exercise.slug);
      if (!cur || x.weightKg > cur.kg || (x.weightKg === cur.kg && x.reps > cur.reps)) {
        top.set(x.exercise.slug, { kg: x.weightKg, reps: x.reps, name: x.exercise.nameVi ?? x.exercise.name });
      }
    }
    for (const [slug, t] of top) {
      const prev = bestKg.get(slug);
      if (prev != null && t.kg > prev && (!start || s.date >= start)) {
        prs.push({ slug, name: t.name, date: iso(s.date), kg: t.kg, reps: t.reps, previousKg: prev });
      }
      if (prev == null || t.kg > prev) bestKg.set(slug, t.kg);
    }
  }
  prs.reverse(); // mới nhất trước

  // --- Khối lượng theo tuần (hoặc theo tháng nếu khoảng > 16 tuần) ---
  const firstDate = start ?? all[0]?.date ?? new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const spanDays = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - firstDate.getTime()) / DAY + 1;
  const byMonth = spanDays > 16 * 7;
  const bucketOf = (d: Date) => {
    if (byMonth) return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    return d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY; // Thứ 2 của tuần
  };
  const buckets = new Map<number, number>();
  // tạo đủ các mốc, kể cả tuần/tháng không tập (cột 0)
  for (let t = bucketOf(firstDate); t <= Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); ) {
    buckets.set(t, 0);
    const d = new Date(t);
    t = byMonth ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) : t + 7 * DAY;
  }
  for (const s of inRange) {
    const k = bucketOf(s.date);
    buckets.set(k, (buckets.get(k) ?? 0) + s.sets.reduce((v, x) => v + (x.weightKg ?? 0) * (x.reps ?? 0), 0));
  }
  const volumeSeries = [...buckets].map(([t, kg]) => ({ start: iso(new Date(t)), kg: Math.round(kg) }));

  const weeks = (days ?? Math.max(7, spanDays)) / 7;
  return {
    period,
    start: start ? iso(start) : all[0] ? iso(all[0].date) : null,
    bucket: byMonth ? ("month" as const) : ("week" as const),
    kpi: {
      sessions: inRange.length,
      perWeek: Math.round((inRange.length / weeks) * 10) / 10,
      volumeKg: volume(inRange),
      prs: prs.length,
      prev: prevStart ? { sessions: prevRange.length, volumeKg: volume(prevRange) } : null,
    },
    volumeSeries,
    exercises,
    prs: prs.slice(0, 8),
  };
}
