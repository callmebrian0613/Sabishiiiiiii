// Gym DNA (AC-18) — tìm quy luật trong chính dữ liệu tập của người dùng.
//
// ĐÂY LÀ TƯƠNG QUAN TRONG NHẬT KÝ, KHÔNG PHẢI THÍ NGHIỆM.
// Người dùng không bốc thăm ngẫu nhiên xem hôm nay nghỉ 60 hay 120 giây. Những
// con số dưới đây cho biết "trong dữ liệu của chú, hai nhóm này khác nhau thế
// nào", KHÔNG cho biết cái nào làm chú khoẻ hơn. Mọi câu chữ trả về phải giữ
// đúng mức đó — nêu dữ kiện, không khuyên bảo.
//
// Hàm thuần, không đụng database, để kiểm được bằng dữ liệu tự dựng.

import { e1rm } from "@/lib/progress";

export type DnaSet = {
  sessionId: string;
  date: Date;
  slug: string;
  name: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  restSec: number | null;
  rpe: number | null;
};

/** Số mẫu tối thiểu. Dưới mức này thì im lặng còn hơn nói một con số vô nghĩa. */
export const MIN_PAIRS = 20;
export const MIN_RPE_SETS = 12;
export const MIN_WEEKS = 4;

/* ------------------------------------------------------------------ */
/* Công cụ chung                                                       */
/* ------------------------------------------------------------------ */

export function median(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/** Hệ số góc của đường thẳng hợp nhất (bình phương tối thiểu). Dưới 2 điểm → NaN. */
export function slope(points: { x: number; y: number }[]): number {
  if (points.length < 2) return NaN;
  const mx = mean(points.map((p) => p.x));
  const my = mean(points.map((p) => p.y));
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  return den === 0 ? NaN : num / den;
}

/* ------------------------------------------------------------------ */
/* 1. Nghỉ lâu hơn thì set sau giữ được bao nhiêu rep?                 */
/* ------------------------------------------------------------------ */

export type RestFinding = {
  /** Ranh giới chia ngắn/dài (giây) — là trung vị của chính dữ liệu người dùng */
  cutSec: number;
  shortMeanDelta: number; // rep chênh lệch trung bình khi nghỉ NGẮN
  longMeanDelta: number; // rep chênh lệch trung bình khi nghỉ DÀI
  shortN: number;
  longN: number;
};

/**
 * So hai set LIÊN TIẾP cùng một bài, CÙNG MỨC TẠ, trong cùng buổi.
 * Lấy chênh lệch rep (set sau − set trước) để khử việc người khoẻ sẵn làm nhiều rep.
 * Cùng mức tạ để khử việc tạ nặng thì rep ít.
 *
 * Vẫn còn nhiễu: set càng về sau càng mệt. Nhưng cả hai nhóm đều chịu chung
 * hiệu ứng đó nên so sánh giữa chúng vẫn có nghĩa.
 */
export function restEffect(sets: DnaSet[]): RestFinding | null {
  const pairs: { rest: number; delta: number }[] = [];

  // gom theo buổi + bài, rồi xét từng cặp set liền nhau
  const groups = new Map<string, DnaSet[]>();
  for (const s of sets) {
    const k = `${s.sessionId}|${s.slug}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(s);
  }

  for (const rows of groups.values()) {
    rows.sort((a, b) => a.setNumber - b.setNumber);
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const cur = rows[i];
      if (cur.restSec == null) continue;
      if (prev.weightKg !== cur.weightKg) continue; // khác tạ thì không so được
      pairs.push({ rest: cur.restSec, delta: cur.reps - prev.reps });
    }
  }

  if (pairs.length < MIN_PAIRS) return null;

  const cut = median(pairs.map((p) => p.rest));
  const short = pairs.filter((p) => p.rest < cut);
  const long = pairs.filter((p) => p.rest >= cut);
  if (short.length < 5 || long.length < 5) return null; // nghỉ gần như cố định → không có gì để so

  return {
    cutSec: Math.round(cut),
    shortMeanDelta: mean(short.map((p) => p.delta)),
    longMeanDelta: mean(long.map((p) => p.delta)),
    shortN: short.length,
    longN: long.length,
  };
}

/* ------------------------------------------------------------------ */
/* 2. Ngủ ít thì cùng mức tạ có thấy nặng hơn không?                   */
/* ------------------------------------------------------------------ */

export type SleepFinding = {
  shortSleepRpe: number;
  normalSleepRpe: number;
  shortN: number;
  normalN: number;
  /** Ngưỡng coi là ngủ ít (phút) */
  thresholdMin: number;
};

/** Dưới mức này coi là ngủ ít. Cùng ngưỡng với `sleepVerdict` trong lib/sleep.ts. */
export const SHORT_SLEEP_MIN = 360;

/**
 * So RPE (mức gắng sức tự chấm) trên CÙNG bài, CÙNG mức tạ, giữa ngày ngủ ít và
 * ngày ngủ đủ. Cùng bài cùng tạ nên nếu RPE khác nhau thì là cảm nhận khác, không
 * phải do bài khác nhau.
 *
 * RPE là số người dùng tự chấm — nó đo cảm giác, không đo sinh lý.
 */
export function sleepEffect(sets: DnaSet[], sleepByDate: Map<string, number>): SleepFinding | null {
  const key = (d: Date) => d.toISOString().slice(0, 10);

  // chỉ giữ những (bài, mức tạ) xuất hiện ở CẢ hai nhóm
  const short: number[] = [];
  const normal: number[] = [];
  const buckets = new Map<string, { short: number[]; normal: number[] }>();

  for (const s of sets) {
    if (s.rpe == null) continue;
    const minutes = sleepByDate.get(key(s.date));
    if (minutes == null) continue;
    const k = `${s.slug}|${s.weightKg}`;
    if (!buckets.has(k)) buckets.set(k, { short: [], normal: [] });
    (minutes < SHORT_SLEEP_MIN ? buckets.get(k)!.short : buckets.get(k)!.normal).push(s.rpe);
  }

  for (const b of buckets.values()) {
    if (b.short.length === 0 || b.normal.length === 0) continue; // không so được thì bỏ
    short.push(...b.short);
    normal.push(...b.normal);
  }

  if (short.length < MIN_RPE_SETS || normal.length < MIN_RPE_SETS) return null;

  return {
    shortSleepRpe: mean(short),
    normalSleepRpe: mean(normal),
    shortN: short.length,
    normalN: normal.length,
    thresholdMin: SHORT_SLEEP_MIN,
  };
}

/* ------------------------------------------------------------------ */
/* 3. Bài nào đang lên, bài nào đứng yên?                              */
/* ------------------------------------------------------------------ */

export type LiftTrend = {
  slug: string;
  name: string;
  /** kg 1RM ước tính tăng thêm mỗi tuần (âm = đang tụt) */
  kgPerWeek: number;
  weeks: number;
  firstBest: number;
  lastBest: number;
  status: "tăng" | "đứng yên" | "giảm";
};

/** Dưới mức này coi như đứng yên — nhiễu tuần này tuần kia cũng cỡ đó. */
const FLAT_KG_PER_WEEK = 0.25;

/**
 * Mỗi bài: lấy 1RM ước tính TỐT NHẤT của từng tuần, rồi tính xem trung bình mỗi
 * tuần tăng bao nhiêu kg. Dùng tuần chứ không dùng từng buổi để bớt nhiễu.
 *
 * Epley chỉ đáng tin với set ≤ 12 rep (xem lib/progress.ts) nên set nhiều rep hơn bị bỏ.
 */
export function liftTrends(sets: DnaSet[], now = new Date(), windowWeeks = 12): LiftTrend[] {
  const since = new Date(now.getTime() - windowWeeks * 7 * 86400000);
  const weekIndex = (d: Date) => Math.floor((d.getTime() - since.getTime()) / (7 * 86400000));

  const byLift = new Map<string, { name: string; bestByWeek: Map<number, number> }>();
  for (const s of sets) {
    if (s.date < since) continue;
    if (s.reps > 12) continue; // Epley không đáng tin ở rep cao
    const w = weekIndex(s.date);
    if (!byLift.has(s.slug)) byLift.set(s.slug, { name: s.name, bestByWeek: new Map() });
    const b = byLift.get(s.slug)!;
    const est = e1rm(s.weightKg, s.reps);
    b.bestByWeek.set(w, Math.max(b.bestByWeek.get(w) ?? 0, est));
  }

  const out: LiftTrend[] = [];
  for (const [slug, { name, bestByWeek }] of byLift) {
    if (bestByWeek.size < MIN_WEEKS) continue;
    const points = [...bestByWeek.entries()].map(([x, y]) => ({ x, y })).sort((a, b) => a.x - b.x);
    const k = slope(points);
    if (!Number.isFinite(k)) continue;
    out.push({
      slug,
      name,
      kgPerWeek: k,
      weeks: points.length,
      firstBest: points[0].y,
      lastBest: points.at(-1)!.y,
      status: k > FLAT_KG_PER_WEEK ? "tăng" : k < -FLAT_KG_PER_WEEK ? "giảm" : "đứng yên",
    });
  }

  return out.sort((a, b) => b.kgPerWeek - a.kgPerWeek);
}
