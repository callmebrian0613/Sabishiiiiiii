import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { TrendChart } from "@/components/charts/trend-chart";
import { displayName } from "@/lib/labels";
import { getExerciseSeries } from "@/lib/progress";

export const metadata: Metadata = { title: "Tiến độ bài tập · Gym Tracker" };

type Params = Promise<{ slug: string }>;

// Tiến độ 1 bài: 1RM ước tính (hoặc reps tối đa) theo thời gian + bảng từng buổi
export default function ExerciseProgressPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-2">
      <BackButton fallback="/progress" label="Tiến độ" />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}

const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const dmy = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
};

async function Detail({ params }: { params: Params }) {
  await connection();
  const series = await getExerciseSeries((await params).slug);
  if (!series) notFound();
  const { lib, points, metric } = series;
  const name = displayName(lib);
  const unit = metric === "e1rm" ? "kg" : "reps";
  const pts = points.filter((p) => p.metric === metric);
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);

  if (pts.length === 0) {
    return (
      <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <h1 className="text-base font-semibold text-gray-900">{name}</h1>
        <p className="text-sm text-gray-600">Chưa có buổi tập nào có bài này.</p>
      </div>
    );
  }

  const first = pts[0];
  const latest = pts.at(-1)!;
  const best = pts.reduce((a, b) => (b.value > a.value ? b : a));
  // Đánh dấu buổi lập kỷ lục mức tạ (nặng hơn mọi buổi trước)
  const prIds = new Set<string>();
  let top = -Infinity;
  for (const [i, p] of pts.entries()) {
    if (p.maxKg != null && p.maxKg > top) {
      if (i > 0) prIds.add(p.sessionId);
      top = p.maxKg;
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-lg font-semibold text-gray-900">{name}</h1>
        <Link href={`/exercise/${lib.slug}`} className="text-[13px] font-medium text-primary">
          Xem hướng dẫn bài
        </Link>
      </header>

      <dl className="grid grid-cols-3 gap-2">
        <Tile label="Hiện tại" value={`${n1(latest.value)} ${unit}`} sub={dmy(latest.date)} />
        <Tile label="Tốt nhất" value={`${n1(best.value)} ${unit}`} sub={best.bestSet} />
        <Tile
          label="Từ lúc đầu"
          value={pts.length < 2 ? "—" : `${latest.value >= first.value ? "▲ +" : "▼ "}${n1(latest.value - first.value)}`}
          sub={pts.length < 2 ? "cần ≥ 2 buổi" : `từ ${n1(first.value)} ${unit}`}
        />
      </dl>

      <TrendChart
        title={metric === "e1rm" ? "1RM ước tính" : "Reps tối đa"}
        unit={unit}
        points={pts.map((p) => ({ date: p.date, value: p.value, note: p.bestSet }))}
        today={today}
        defaultRange="all"
        decimals={metric === "e1rm" ? 1 : 0}
      />

      {/* Bảng từng buổi — cũng là bản dạng bảng của biểu đồ */}
      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">Từng buổi ({pts.length})</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wide text-gray-500">
              <th className="py-1.5 text-left font-medium">Ngày</th>
              <th className="py-1.5 text-left font-medium">Set tốt nhất</th>
              <th className="py-1.5 text-right font-medium">{metric === "e1rm" ? "1RM ~" : "Reps"}</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[...pts].reverse().map((p) => (
              <tr key={p.sessionId} className="border-t border-gray-50">
                <td className="py-2">
                  <Link href={`/session/${p.sessionId}`} className="text-primary">
                    {dmy(p.date)}
                  </Link>
                </td>
                <td className="py-2 text-gray-900">
                  {p.bestSet}
                  {prIds.has(p.sessionId) && (
                    <span className="ml-1.5 rounded-full bg-success-bg px-1.5 py-0.5 text-[11px] font-medium text-success">🏆 Kỷ lục</span>
                  )}
                </td>
                <td className="py-2 text-right font-medium text-gray-900">{n1(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {metric === "e1rm" && (
          <p className="text-[11px] text-gray-500">1RM ước tính theo Epley: kg × (1 + reps/30), chỉ tính set ≤ 12 reps.</p>
        )}
      </section>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3">
      <dt className="text-[12px] text-gray-600">{label}</dt>
      <dd className="text-base font-semibold text-gray-900">{value}</dd>
      <dd className="truncate text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}
