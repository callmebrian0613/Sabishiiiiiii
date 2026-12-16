import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BodyLogForm, ProfileForm, type DayEntry } from "@/components/me/body-forms";
import { TrendChart } from "@/components/charts/trend-chart";
import { GOAL_LABEL } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Tôi · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Roadmap bước 12 — chỉ số cơ thể theo ngày: cân nặng, số đo vòng, calo nạp / đốt
export default function MePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Me searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const dm = (d: Date) => `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

const MEASURES = [
  ["chestCm", "Ngực"],
  ["waistCm", "Eo"],
  ["armCm", "Tay"],
  ["thighCm", "Đùi"],
  ["calfCm", "Bắp chân"],
] as const;

async function Me({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const today = iso(todayUtc);

  const [user, metrics, calories] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: CURRENT_USER_ID } }),
    prisma.bodyMetric.findMany({ where: { userId: CURRENT_USER_ID }, orderBy: { date: "asc" } }),
    prisma.dailyCalorie.findMany({ where: { userId: CURRENT_USER_ID }, orderBy: { date: "asc" } }),
  ]);

  // Gộp theo ngày cho form (sửa / ghi bù)
  const entries: Record<string, DayEntry> = {};
  const blank: DayEntry = { weightKg: null, chestCm: null, waistCm: null, armCm: null, thighCm: null, calfCm: null, caloriesIn: null, caloriesOut: null };
  for (const m of metrics) entries[iso(m.date)] = { ...blank, ...entries[iso(m.date)], weightKg: m.weightKg, chestCm: m.chestCm, waistCm: m.waistCm, armCm: m.armCm, thighCm: m.thighCm, calfCm: m.calfCm };
  for (const c of calories) entries[iso(c.date)] = { ...blank, ...entries[iso(c.date)], caloriesIn: c.caloriesIn, caloriesOut: c.caloriesOut };

  const rawDate = (await searchParams).date;
  const wanted = Array.isArray(rawDate) ? rawDate[0] : rawDate;
  const initialDate = wanted && /^\d{4}-\d{2}-\d{2}$/.test(wanted) && wanted <= today ? wanted : today;

  // Cân nặng
  const weights = metrics.filter((m) => m.weightKg != null).map((m) => ({ date: m.date, kg: m.weightKg! }));
  const latest = weights.at(-1);
  const weekAgo = latest ? [...weights].reverse().find((w) => latest.date.getTime() - w.date.getTime() >= 7 * 86400000) : undefined;
  const start = user.startWeightKg ?? weights[0]?.kg ?? null;
  const bmi = latest && user.heightCm ? latest.kg / (user.heightCm / 100) ** 2 : null;
  // Màu delta = hướng × mục tiêu: tăng cơ → tăng là tốt; giảm mỡ → giảm là tốt; còn lại trung tính
  const upIsGood = user.goal === "BUILD_MUSCLE" ? true : user.goal === "LOSE_FAT" ? false : null;

  // Calo 7 ngày gần nhất (có ghi)
  const cal7 = calories.filter((c) => todayUtc.getTime() - c.date.getTime() < 7 * 86400000).reverse();
  const both = cal7.filter((c) => c.caloriesIn != null && c.caloriesOut != null);
  const avgNet = both.length ? Math.round(both.reduce((t, c) => t + c.caloriesIn! - c.caloriesOut!, 0) / both.length) : null;

  // Số đo: lần đầu vs gần nhất cho từng vòng
  const measureRows = MEASURES.map(([key, label]) => {
    const vals = metrics.filter((m) => m[key] != null).map((m) => ({ date: m.date, v: m[key] as number }));
    return { key, label, first: vals[0], last: vals.at(-1) };
  }).filter((r) => r.last);

  const recent = Object.keys(entries).sort().reverse().slice(0, 10);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-base font-semibold text-gray-900">{user.name}</h1>
        <p className="text-[13px] text-gray-600">
          {user.goal ? `Mục tiêu: ${GOAL_LABEL[user.goal]}` : "Chưa đặt mục tiêu"}
          {" · "}
          <Link href="/onboarding" className="font-medium text-primary">
            Đổi
          </Link>
        </p>
      </header>

      {/* Ô số liệu nhanh */}
      <dl className="grid grid-cols-2 gap-3">
        <Tile label="Cân nặng" value={latest ? `${n1(latest.kg)} kg` : "—"} sub={latest ? `ngày ${dm(latest.date)}` : "chưa có"} />
        <DeltaTile label="7 ngày qua" delta={latest && weekAgo ? latest.kg - weekAgo.kg : null} upIsGood={upIsGood} sub={weekAgo ? `từ ${dm(weekAgo.date)}` : "chưa đủ dữ liệu"} />
        <DeltaTile label="Từ lúc bắt đầu" delta={latest && start != null ? latest.kg - start : null} upIsGood={upIsGood} sub={start != null ? `bắt đầu ${n1(start)} kg` : "—"} />
        <Tile
          label="BMI"
          value={bmi ? n1(bmi) : "—"}
          sub={bmi ? (bmi < 18.5 ? "thiếu cân" : bmi < 23 ? "bình thường (chuẩn châu Á)" : bmi < 25 ? "thừa cân" : "béo phì") : "nhập chiều cao ở Hồ sơ"}
        />
      </dl>

      <TrendChart title="Cân nặng" unit="kg" points={weights.map((w) => ({ date: iso(w.date), value: w.kg }))} today={today} />

      <BodyLogForm key={initialDate} entries={entries} today={today} initialDate={initialDate} />

      {/* Calo 7 ngày — bảng thay vì biểu đồ: đọc từng ngày + chênh lệch rõ hơn trên điện thoại */}
      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Calo 7 ngày</h2>
          {avgNet != null && (
            <p className="text-[13px] text-gray-600">
              TB chênh lệch{" "}
              <span className="font-semibold text-gray-900">
                {avgNet > 0 ? "+" : ""}
                {avgNet.toLocaleString("vi-VN")} kcal/ngày
              </span>
            </p>
          )}
        </div>
        {cal7.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-600">Chưa ghi calo trong 7 ngày qua.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-gray-500">
                <th className="py-1.5 text-left font-medium">Ngày</th>
                <th className="py-1.5 text-right font-medium">Nạp</th>
                <th className="py-1.5 text-right font-medium">Đốt</th>
                <th className="py-1.5 text-right font-medium">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {cal7.map((c) => {
                const net = c.caloriesIn != null && c.caloriesOut != null ? c.caloriesIn - c.caloriesOut : null;
                return (
                  <tr key={c.id} className="border-t border-gray-50">
                    <td className="py-2 text-gray-700">{dm(c.date)}</td>
                    <td className="py-2 text-right text-gray-900">{c.caloriesIn?.toLocaleString("vi-VN") ?? "—"}</td>
                    <td className="py-2 text-right text-gray-900">{c.caloriesOut?.toLocaleString("vi-VN") ?? "—"}</td>
                    <td className="py-2 text-right font-medium text-gray-900">
                      {net == null ? "—" : `${net > 0 ? "▲ +" : net < 0 ? "▼ " : ""}${net.toLocaleString("vi-VN")}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <p className="text-[11px] text-gray-500">▲ nạp nhiều hơn đốt (dư) · ▼ đốt nhiều hơn nạp (thâm hụt)</p>
      </section>

      {/* Số đo vòng: lần đầu → gần nhất */}
      {measureRows.length > 0 && (
        <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-900">Số đo vòng (cm)</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-gray-500">
                <th className="py-1.5 text-left font-medium">Vòng</th>
                <th className="py-1.5 text-right font-medium">Lần đầu</th>
                <th className="py-1.5 text-right font-medium">Gần nhất</th>
                <th className="py-1.5 text-right font-medium">Thay đổi</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {measureRows.map((r) => {
                const d = r.last!.v - r.first!.v;
                return (
                  <tr key={r.key} className="border-t border-gray-50">
                    <td className="py-2 text-gray-700">{r.label}</td>
                    <td className="py-2 text-right text-gray-600">
                      {n1(r.first!.v)} <span className="text-[11px] text-gray-400">{dm(r.first!.date)}</span>
                    </td>
                    <td className="py-2 text-right text-gray-900">
                      {n1(r.last!.v)} <span className="text-[11px] text-gray-400">{dm(r.last!.date)}</span>
                    </td>
                    <td className="py-2 text-right font-medium text-gray-900">
                      {Math.abs(d) < 0.05 ? "—" : `${d > 0 ? "+" : ""}${n1(d)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Các lần ghi gần đây — chạm để sửa; cũng là bản dạng bảng của biểu đồ */}
      {recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Ghi gần đây</h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {recent.map((d) => {
              const e = entries[d];
              const parts = [
                e.weightKg != null && `${n1(e.weightKg)} kg`,
                MEASURES.some(([k]) => e[k] != null) && "số đo",
                e.caloriesIn != null && `nạp ${e.caloriesIn.toLocaleString("vi-VN")}`,
                e.caloriesOut != null && `đốt ${e.caloriesOut.toLocaleString("vi-VN")}`,
              ].filter(Boolean);
              const date = new Date(`${d}T00:00:00Z`);
              return (
                <li key={d}>
                  <Link
                    href={`/me?date=${d}#log`}
                    scroll={false}
                    className={`flex min-h-12 items-center justify-between gap-3 px-4 py-2 active:bg-gray-50 ${d === initialDate ? "bg-primary-0" : ""}`}
                  >
                    <span className="w-20 shrink-0 text-sm text-gray-700">
                      {date.toLocaleDateString("vi-VN", { weekday: "short", timeZone: "UTC" })} {dm(date)}
                    </span>
                    <span className="flex-1 truncate text-right text-sm text-gray-900">{parts.join(" · ")}</span>
                    <span className="text-xs font-medium text-primary">Sửa</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ProfileForm heightCm={user.heightCm} startWeightKg={user.startWeightKg} defaultRestSec={user.defaultRestSec} />
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3">
      <dt className="text-[13px] text-gray-600">{label}</dt>
      <dd className="text-lg font-semibold text-gray-900">{value}</dd>
      <dd className="truncate text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}

/** Ô thay đổi: dấu ▲▼ + số có dấu (không chỉ dựa vào màu); màu theo mục tiêu. */
function DeltaTile({ label, delta, upIsGood, sub }: { label: string; delta: number | null; upIsGood: boolean | null; sub: string }) {
  const flat = delta == null || Math.abs(delta) < 0.05;
  const good = flat || upIsGood == null ? null : delta! > 0 === upIsGood;
  const tone = good == null ? "text-gray-900" : good ? "text-success" : "text-warning";
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3">
      <dt className="text-[13px] text-gray-600">{label}</dt>
      <dd className={`text-lg font-semibold ${tone}`}>
        {delta == null ? "—" : flat ? "= 0 kg" : `${delta > 0 ? "▲ +" : "▼ "}${n1(delta)} kg`}
      </dd>
      <dd className="truncate text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}
