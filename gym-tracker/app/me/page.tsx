import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import { BodyLogForm, ProfileForm, type DayEnergyHint, type DayEntry } from "@/components/me/body-forms";
import { dayEnergy, GOAL_ADJUST, missingForBmr, type DayEnergy } from "@/lib/energy";
import { GOAL_LABEL, WEEKDAY_SHORT } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Tôi · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Roadmap bước 12 — chỉ số cơ thể + năng lượng. Calo đốt do app ƯỚC TÍNH (người dùng không cần tự biết).
export default function MePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Me searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const dm = (d: Date) => `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
const n1 = (v: number) => v.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
const kcal = (v: number) => v.toLocaleString("vi-VN");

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
  const since30 = new Date(todayUtc.getTime() - 29 * DAY);

  const [user, metrics, calories, sessions] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: CURRENT_USER_ID } }),
    prisma.bodyMetric.findMany({ where: { userId: CURRENT_USER_ID }, orderBy: { date: "asc" } }),
    prisma.dailyCalorie.findMany({ where: { userId: CURRENT_USER_ID }, orderBy: { date: "asc" } }),
    prisma.workoutSession.findMany({
      where: { userId: CURRENT_USER_ID, date: { gte: since30 }, endedAt: { not: null } },
      select: {
        date: true,
        startedAt: true,
        endedAt: true,
        sets: {
          where: { exercise: { kind: "CARDIO" } },
          select: { durationSec: true, distanceM: true, caloriesBurned: true },
        },
      },
    }),
  ]);

  // Gộp theo ngày cho form (sửa / ghi bù)
  const entries: Record<string, DayEntry> = {};
  const blank: DayEntry = { weightKg: null, chestCm: null, waistCm: null, armCm: null, thighCm: null, calfCm: null, caloriesIn: null, caloriesOut: null };
  for (const m of metrics) {
    entries[iso(m.date)] = { ...blank, ...entries[iso(m.date)], weightKg: m.weightKg, chestCm: m.chestCm, waistCm: m.waistCm, armCm: m.armCm, thighCm: m.thighCm, calfCm: m.calfCm };
  }
  for (const c of calories) entries[iso(c.date)] = { ...blank, ...entries[iso(c.date)], caloriesIn: c.caloriesIn, caloriesOut: c.caloriesOut };

  const rawDate = (await searchParams).date;
  const wanted = Array.isArray(rawDate) ? rawDate[0] : rawDate;
  const initialDate = wanted && /^\d{4}-\d{2}-\d{2}$/.test(wanted) && wanted <= today ? wanted : today;

  // Cân nặng
  const weights = metrics.filter((m) => m.weightKg != null).map((m) => ({ date: m.date, kg: m.weightKg! }));
  const latest = weights.at(-1);
  const weekAgo = latest ? [...weights].reverse().find((w) => latest.date.getTime() - w.date.getTime() >= 7 * DAY) : undefined;
  const start = user.startWeightKg ?? weights[0]?.kg ?? null;
  const bmi = latest && user.heightCm ? latest.kg / (user.heightCm / 100) ** 2 : null;
  const upIsGood = user.goal === "BUILD_MUSCLE" ? true : user.goal === "LOSE_FAT" ? false : null;

  // Năng lượng 30 ngày: cân gần nhất tính tới ngày đó + buổi tập của ngày; đồng hồ (caloriesOut) ghi đè ước tính
  const weightOn = (d: Date) => [...weights].reverse().find((w) => w.date <= d)?.kg ?? weights[0]?.kg ?? null;
  const energy: Record<string, DayEnergyHint> = {};
  const energyDetail: Record<string, DayEnergy> = {};
  for (let t = since30.getTime(); t <= todayUtc.getTime(); t += DAY) {
    const d = new Date(t);
    const kg = weightOn(d);
    if (kg == null) continue;
    const est = dayEnergy(
      user,
      kg,
      user.goal,
      sessions.filter((s) => s.date.getTime() === t).map((s) => ({ startedAt: s.startedAt, endedAt: s.endedAt, cardio: s.sets })),
    );
    if (!est) continue;
    const watch = entries[iso(d)]?.caloriesOut;
    const burn = watch ?? est.burn;
    energy[iso(d)] = { burn, target: Math.round((burn + (user.goal ? GOAL_ADJUST[user.goal].kcal : 0)) / 10) * 10 };
    energyDetail[iso(d)] = est;
  }
  const missing = missingForBmr(user, latest?.kg ?? null);
  const todayEnergy = energy[today];
  const todayDetail = energyDetail[today];
  const eatenToday = entries[today]?.caloriesIn ?? null;

  // 7 ngày có ghi "đã ăn" → so với đốt ước tính
  const eat7 = calories
    .filter((c) => c.caloriesIn != null && todayUtc.getTime() - c.date.getTime() < 7 * DAY)
    .reverse()
    .map((c) => ({ date: c.date, eaten: c.caloriesIn!, burn: energy[iso(c.date)]?.burn ?? null, watch: c.caloriesOut != null }));

  // Số đo: lần đầu vs gần nhất
  const measureRows = MEASURES.map(([key, label]) => {
    const vals = metrics.filter((m) => m[key] != null).map((m) => ({ date: m.date, v: m[key] as number }));
    return { key, label, first: vals[0], last: vals.at(-1) };
  }).filter((r) => r.last);

  // Nhật ký: mọi ngày có ghi, mới nhất trước; thay đổi cân so với lần cân trước đó
  const logDays = Object.keys(entries).sort().reverse();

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

      {/* Năng lượng hôm nay — app ước tính, người dùng chỉ cần (tuỳ chọn) ghi đã ăn bao nhiêu */}
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-900">Hôm nay nên ăn</h2>
        {todayEnergy && todayDetail ? (
          <>
            <p className="text-3xl font-semibold text-gray-900">
              ~{kcal(todayEnergy.target)} <span className="text-base font-medium text-gray-600">kcal</span>
            </p>
            {eatenToday != null ? (
              <div className="space-y-1">
                <div
                  className="h-2 overflow-hidden rounded-full bg-primary-100"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={todayEnergy.target}
                  aria-valuenow={eatenToday}
                  aria-label="Đã ăn so với mục tiêu"
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (eatenToday / todayEnergy.target) * 100)}%` }} />
                </div>
                <p className="text-[13px] text-gray-700">
                  Đã ăn <span className="font-semibold text-gray-900">{kcal(eatenToday)}</span> ·{" "}
                  {eatenToday < todayEnergy.target ? `còn ~${kcal(todayEnergy.target - eatenToday)} kcal` : `vượt ${kcal(eatenToday - todayEnergy.target)} kcal`}
                </p>
              </div>
            ) : (
              <Link href="/me#log" className="inline-flex min-h-9 items-center text-[13px] font-medium text-primary">
                + Ghi đã ăn bao nhiêu (tuỳ chọn)
              </Link>
            )}
            <p className="border-t border-gray-100 pt-2 text-[12px] leading-relaxed text-gray-600">
              {entries[today]?.caloriesOut != null ? (
                <>Đốt {kcal(todayEnergy.burn)} kcal (từ đồng hồ)</>
              ) : (
                <>
                  Đốt ~{kcal(todayDetail.burn)} = cơ thể {kcal(todayDetail.base)}
                  {todayDetail.workout > 0 ? ` + buổi tập ${kcal(todayDetail.workout)}` : " (hôm nay chưa tập)"}
                </>
              )}
              {user.goal && ` · ${GOAL_ADJUST[user.goal].text}`}. Đây là ước tính, sai số khoảng ±10%.
            </p>
          </>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-gray-700">
              App sẽ tự ước tính calo đốt mỗi ngày và gợi ý nên ăn bao nhiêu. Chỉ cần thêm: <span className="font-medium">{missing.join(", ")}</span>.
            </p>
            <Link
              href={missing.includes("cân nặng") && missing.length === 1 ? "/me#log" : "/me#profile"}
              className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-white"
            >
              {missing.includes("cân nặng") && missing.length === 1 ? "Ghi cân nặng" : "Điền Hồ sơ"}
            </Link>
          </div>
        )}
      </section>

      <TrendChart title="Cân nặng" unit="kg" points={weights.map((w) => ({ date: iso(w.date), value: w.kg }))} today={today} />

      <BodyLogForm key={initialDate} entries={entries} energy={energy} today={today} initialDate={initialDate} />

      {/* Cân bằng năng lượng 7 ngày — chỉ những ngày có ghi "đã ăn" */}
      {eat7.length > 0 && (
        <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
          <h2 className="text-sm font-semibold text-gray-900">Ăn so với đốt — 7 ngày</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-gray-500">
                <th className="py-1.5 text-left font-medium">Ngày</th>
                <th className="py-1.5 text-right font-medium">Đã ăn</th>
                <th className="py-1.5 text-right font-medium">Đốt</th>
                <th className="py-1.5 text-right font-medium">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {eat7.map((r) => {
                const net = r.burn != null ? r.eaten - r.burn : null;
                return (
                  <tr key={iso(r.date)} className="border-t border-gray-50">
                    <td className="py-2 text-gray-700">{dm(r.date)}</td>
                    <td className="py-2 text-right text-gray-900">{kcal(r.eaten)}</td>
                    <td className="py-2 text-right text-gray-600">{r.burn == null ? "—" : `${r.watch ? "" : "~"}${kcal(r.burn)}`}</td>
                    <td className="py-2 text-right font-medium text-gray-900">
                      {net == null ? "—" : `${net > 0 ? "▲ +" : net < 0 ? "▼ " : ""}${kcal(net)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[11px] text-gray-500">~ = app ước tính · ▲ ăn dư · ▼ thâm hụt</p>
        </section>
      )}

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
                    <td className="py-2 text-right font-medium text-gray-900">{Math.abs(d) < 0.05 ? "—" : `${d > 0 ? "+" : ""}${n1(d)}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {/* Nhật ký — cùng kiểu danh sách Lịch sử; cũng là bản dạng bảng của biểu đồ cân nặng */}
      {logDays.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Nhật ký</h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {logDays.slice(0, 7).map((d) => (
              <LogRow key={d} day={d} e={entries[d]} prevKg={prevWeight(weights, d)} upIsGood={upIsGood} active={d === initialDate} />
            ))}
          </ul>
          {logDays.length > 7 && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center text-sm font-medium text-primary">
                <span className="group-open:hidden">Xem thêm {logDays.length - 7} ngày</span>
                <span className="hidden group-open:inline">Thu gọn</span>
              </summary>
              <ul className="mt-2 divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
                {logDays.slice(7).map((d) => (
                  <LogRow key={d} day={d} e={entries[d]} prevKg={prevWeight(weights, d)} upIsGood={upIsGood} active={d === initialDate} />
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      <ProfileForm
        sex={user.sex}
        birthYear={user.birthYear}
        heightCm={user.heightCm}
        activityFactor={user.activityFactor}
        startWeightKg={user.startWeightKg}
        defaultRestSec={user.defaultRestSec}
      />
    </div>
  );
}

/** Cân nặng của lần cân ngay trước ngày `day`. */
function prevWeight(weights: { date: Date; kg: number }[], day: string) {
  return [...weights].reverse().find((w) => iso(w.date) < day)?.kg ?? null;
}

function LogRow({
  day,
  e,
  prevKg,
  upIsGood,
  active,
}: {
  day: string;
  e: DayEntry;
  prevKg: number | null;
  upIsGood: boolean | null;
  active: boolean;
}) {
  const date = new Date(`${day}T00:00:00Z`);
  const delta = e.weightKg != null && prevKg != null ? e.weightKg - prevKg : null;
  const flat = delta != null && Math.abs(delta) < 0.05;
  const good = delta == null || flat || upIsGood == null ? null : delta > 0 === upIsGood;
  const extras = [
    MEASURES.some(([k]) => e[k] != null) && "📏 số đo",
    e.caloriesIn != null && `🍽 ${kcal(e.caloriesIn)} kcal`,
  ].filter(Boolean);

  return (
    <li>
      <Link
        href={`/me?date=${day}#log`}
        scroll={false}
        aria-label={`Sửa ngày ${dm(date)}`}
        className={`flex min-h-14 items-center gap-3 px-4 py-2 active:bg-gray-50 ${active ? "bg-primary-0" : ""}`}
      >
        <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-md bg-gray-50 text-gray-700">
          <span className="text-[10px] font-medium leading-none">{WEEKDAY_SHORT[(date.getUTCDay() + 6) % 7]}</span>
          <span className="text-base font-semibold leading-tight">{date.getUTCDate()}</span>
        </span>
        <span className="min-w-0 flex-1">
          {e.weightKg != null ? (
            <span className="flex items-baseline gap-2">
              <span className="text-base font-semibold text-gray-900">{n1(e.weightKg)} kg</span>
              {delta != null && (
                <span className={`text-xs font-medium ${good == null ? "text-gray-500" : good ? "text-success" : "text-warning"}`}>
                  {flat ? "=" : `${delta > 0 ? "▲ +" : "▼ "}${n1(delta)}`}
                </span>
              )}
            </span>
          ) : (
            <span className="text-sm text-gray-500">Không cân</span>
          )}
          {extras.length > 0 && <span className="block truncate text-xs text-gray-600">{extras.join(" · ")}</span>}
        </span>
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </li>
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
      <dd className={`text-lg font-semibold ${tone}`}>{delta == null ? "—" : flat ? "= 0 kg" : `${delta > 0 ? "▲ +" : "▼ "}${n1(delta)} kg`}</dd>
      <dd className="truncate text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}
