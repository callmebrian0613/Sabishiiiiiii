import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { VolumeBars } from "@/components/charts/volume-bars";
import { TargetForm } from "@/components/targets/target-form";
import { TargetList } from "@/components/targets/target-list";
import { getProgress, PERIODS, type ExerciseProgress, type Period } from "@/lib/progress";
import { getTargets } from "@/lib/targets-data";
import { getCurrentUserId } from "@/lib/user";
import { formatVolume } from "@/lib/session-stats";

export const metadata: Metadata = { title: "Tiến độ · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Roadmap bước 13 — Progress dashboard: so sánh với khoảng trước / với lúc bắt đầu
export default function ProgressPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-base font-semibold text-gray-900">Tiến độ</h1>
        <div className="flex gap-3">
          <Link href="/progress/dna" className="text-[13px] font-medium text-primary">
            Gym DNA
          </Link>
          <Link href="/history" className="text-[13px] font-medium text-primary">
            Lịch sử tập →
          </Link>
        </div>
      </div>
      <Suspense fallback={<div className="h-[640px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const dm = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};

async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const raw = (await searchParams).period;
  const period = (PERIODS.find((p) => p.key === (Array.isArray(raw) ? raw[0] : raw))?.key ?? "4w") as Period;
  const [data, targets] = await Promise.all([getProgress(period), getTargets(await getCurrentUserId())]);
  const now = new Date();
  const todayIso = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
  const label = PERIODS.find((p) => p.key === period)!.label;
  const prevLabel = `${label} trước`;
  const { kpi } = data;

  if (kpi.sessions === 0 && period === "all") {
    return (
      <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <p className="text-sm font-semibold text-gray-900">Chưa có buổi tập nào</p>
        <p className="text-[13px] text-gray-600">Tập và kết thúc vài buổi để xem tiến độ ở đây.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bộ lọc khoảng thời gian — 1 hàng, áp cho mọi thứ bên dưới */}
      <nav aria-label="Khoảng thời gian" className="grid grid-cols-3 rounded-lg bg-gray-100 p-1">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={p.key === "4w" ? "/progress" : `/progress?period=${p.key}`}
            replace
            scroll={false}
            aria-current={p.key === period ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-md text-sm font-medium ${
              p.key === period ? "bg-white text-primary shadow-sm" : "text-gray-700"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      {data.start && (
        <p className="-mt-2 text-center text-[13px] text-gray-600">
          Từ {dm(data.start)} đến hôm nay · {kpi.sessions} buổi
        </p>
      )}

      {/* Mục tiêu (AC-13) */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-gray-900">Mục tiêu</h2>
        {targets.length > 0 && (
          <TargetList
            targets={targets.map((t) => ({
              id: t.id,
              kind: t.kind,
              value: t.value,
              startValue: t.startValue,
              current: t.current,
              deadline: t.deadline ? `${t.deadline.getUTCDate()}/${t.deadline.getUTCMonth() + 1}` : null,
              exercise: t.exercise,
              progress: t.progress,
            }))}
          />
        )}
        <TargetForm today={todayIso} />
      </section>

      {/* Ô số liệu */}
      <dl className="grid grid-cols-3 gap-2">
        <Kpi
          label="Buổi / tuần"
          value={n1(kpi.perWeek)}
          delta={kpi.prev ? kpi.sessions - kpi.prev.sessions : null}
          deltaText={kpi.prev ? `${Math.abs(kpi.sessions - kpi.prev.sessions)} buổi` : null}
          prevLabel={prevLabel}
        />
        <Kpi
          label="Khối lượng"
          value={formatVolume(kpi.volumeKg)}
          delta={kpi.prev ? kpi.volumeKg - kpi.prev.volumeKg : null}
          deltaText={kpi.prev && kpi.prev.volumeKg > 0 ? `${Math.abs(Math.round(((kpi.volumeKg - kpi.prev.volumeKg) / kpi.prev.volumeKg) * 100))}%` : null}
          prevLabel={prevLabel}
        />
        <Kpi label="Kỷ lục mới" value={String(kpi.prs)} delta={null} deltaText={null} prevLabel={prevLabel} />
      </dl>

      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">
          Khối lượng tạ theo {data.bucket === "month" ? "tháng" : "tuần"}
        </h2>
        <p className="text-[13px] text-gray-600">Tổng kg × reps của các bài có tạ.</p>
        <VolumeBars series={data.volumeSeries} bucket={data.bucket} />
      </section>

      {/* Từng bài */}
      <section className="space-y-2">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Sức mạnh từng bài</h2>
          <p className="text-[13px] text-gray-600">
            1RM ước tính = mức tạ nâng được 1 lần, ước từ set tốt nhất mỗi buổi. Thay đổi tính từ buổi đầu trong {label.toLowerCase()}.
          </p>
        </div>
        {data.exercises.length === 0 ? (
          <p className="rounded-lg border border-gray-100 bg-white p-6 text-center text-sm text-gray-600">
            Không có buổi tập nào trong {label.toLowerCase()} qua.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {data.exercises.map((e) => (
              <ExerciseRow key={e.slug} e={e} />
            ))}
          </ul>
        )}
      </section>

      {/* Kỷ lục */}
      {data.prs.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-900">Kỷ lục mức tạ gần đây</h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {data.prs.map((p) => (
              <li key={`${p.slug}-${p.date}`}>
                <Link href={`/progress/${p.slug}`} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-gray-50">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success-bg text-base" aria-hidden>
                    🏆
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900">{p.name}</span>
                    <span className="block text-xs text-gray-600">
                      {dm(p.date)} · trước đó {n1(p.previousKg)} kg
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold text-gray-900">
                      {n1(p.kg)} kg × {p.reps}
                    </span>
                    <span className="block text-xs font-medium text-success">▲ +{n1(p.kg - p.previousKg)} kg</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Kpi({
  label,
  value,
  delta,
  deltaText,
  prevLabel,
}: {
  label: string;
  value: string;
  delta: number | null;
  deltaText: string | null;
  prevLabel: string;
}) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3">
      <dt className="text-[12px] text-gray-600">{label}</dt>
      <dd className="text-lg font-semibold text-gray-900">{value}</dd>
      {delta != null && deltaText != null && (
        <dd className={`text-[11px] font-medium ${delta > 0 ? "text-success" : delta < 0 ? "text-warning" : "text-gray-500"}`}>
          {delta > 0 ? "▲" : delta < 0 ? "▼" : "="} {delta === 0 ? `bằng ${prevLabel}` : `${deltaText} so với ${prevLabel}`}
        </dd>
      )}
    </div>
  );
}

function ExerciseRow({ e }: { e: ExerciseProgress }) {
  const change = e.latest.value - e.first.value;
  const pct = e.first.value ? Math.round((change / e.first.value) * 100) : 0;
  const unit = e.metric === "e1rm" ? "kg" : "reps";
  return (
    <li>
      <Link href={`/progress/${e.slug}`} className="flex min-h-16 items-center gap-3 px-4 py-2.5 active:bg-gray-50">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-gray-900">{e.name}</span>
          <span className="block text-xs text-gray-600">
            {e.metric === "e1rm" ? "1RM ~" : "Tối đa"} {n1(e.latest.value)} {unit} · {e.sessions} buổi
          </span>
        </span>
        <Sparkline values={e.spark} />
        <span
          className={`w-20 shrink-0 text-right text-[13px] font-medium ${
            e.sessions < 2 ? "text-gray-400" : change > 0 ? "text-success" : change < 0 ? "text-warning" : "text-gray-600"
          }`}
        >
          {e.sessions < 2
            ? "mới tập"
            : Math.abs(change) < 0.05
              ? "= giữ"
              : `${change > 0 ? "▲ +" : "▼ "}${n1(change)} ${unit}`}
          {e.sessions >= 2 && Math.abs(change) >= 0.05 && <span className="block text-[11px] font-normal text-gray-500">{pct > 0 ? "+" : ""}{pct}%</span>}
        </span>
      </Link>
    </li>
  );
}

/** Sparkline: đường xám (nhấn nhẹ), điểm mới nhất màu primary. Giá trị đã có ở chữ bên cạnh → ẩn với screen reader. */
function Sparkline({ values }: { values: number[] }) {
  const W = 56;
  const Hh = 24;
  if (values.length < 2) return <span className="w-14 shrink-0" aria-hidden />;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => [2 + (i / (values.length - 1)) * (W - 6), 3 + (1 - (v - lo) / span) * (Hh - 6)]);
  const [lx, ly] = pts.at(-1)!;
  return (
    <svg width={W} height={Hh} className="shrink-0" aria-hidden>
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--gray-400)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={2.5} fill="var(--primary-500)" />
    </svg>
  );
}
