import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import type { DayEnergyHint, DayEntry } from "@/components/me/body-forms";
import { LogSheet } from "@/components/me/log-sheet";
import { dayEnergy, GOAL_ADJUST, missingForBmr, type DayEnergy } from "@/lib/energy";
import { GOAL_LABEL, WEEKDAY_SHORT } from "@/lib/labels";
import { getKcalByDate } from "@/lib/nutrition";
import { formatSleep, QUALITY_LABEL, sleepVerdict } from "@/lib/sleep";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Tôi · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Tab "Tôi": 1 thẻ chính (cân nặng + biểu đồ + nút ghi), năng lượng hôm nay, số đo, nhật ký.
// Form nhập nằm trong bottom sheet (?log=YYYY-MM-DD), hồ sơ ở trang riêng (/me/profile).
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
  ["waistCm", "Eo"],
  ["chestCm", "Ngực"],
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

  const userId = await getCurrentUserId();

  const [user, metrics, calories, sleeps, sessions, foodKcal] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.bodyMetric.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.dailyCalorie.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.sleepLog.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.workoutSession.findMany({
      where: { userId, date: { gte: since30 }, endedAt: { not: null } },
      select: {
        date: true,
        startedAt: true,
        endedAt: true,
        sets: { where: { exercise: { kind: "CARDIO" } }, select: { durationSec: true, distanceM: true, caloriesBurned: true } },
      },
    }),
    getKcalByDate(userId, since30, todayUtc),
  ]);

  // Dữ liệu theo ngày (cho sheet nhập + nhật ký)
  const entries: Record<string, DayEntry> = {};
  const blank: DayEntry = {
    weightKg: null, chestCm: null, waistCm: null, armCm: null, thighCm: null, calfCm: null,
    caloriesIn: null, caloriesOut: null,
    bedTime: null, wakeTime: null, sleepMinutes: null, quality: null,
  };
  for (const m of metrics) {
    entries[iso(m.date)] = { ...blank, ...entries[iso(m.date)], weightKg: m.weightKg, chestCm: m.chestCm, waistCm: m.waistCm, armCm: m.armCm, thighCm: m.thighCm, calfCm: m.calfCm };
  }
  for (const c of calories) entries[iso(c.date)] = { ...blank, ...entries[iso(c.date)], caloriesIn: c.caloriesIn, caloriesOut: c.caloriesOut };
  for (const s of sleeps) {
    entries[iso(s.date)] = {
      ...blank,
      ...entries[iso(s.date)],
      bedTime: s.bedTime,
      wakeTime: s.wakeTime,
      sleepMinutes: s.minutes,
      quality: s.quality,
    };
  }

  // ?log=YYYY-MM-DD mở bottom sheet; &do=measures mở sẵn phần số đo
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const logParam = one(sp.log);
  const logDate = logParam && /^\d{4}-\d{2}-\d{2}$/.test(logParam) && logParam <= today ? logParam : null;

  // Cân nặng
  const weights = metrics.filter((m) => m.weightKg != null).map((m) => ({ date: m.date, kg: m.weightKg! }));
  const latest = weights.at(-1);
  const weekAgo = latest ? [...weights].reverse().find((w) => latest.date.getTime() - w.date.getTime() >= 7 * DAY) : undefined;
  const start = user.startWeightKg ?? weights[0]?.kg ?? null;
  const bmi = latest && user.heightCm ? latest.kg / (user.heightCm / 100) ** 2 : null;
  const upIsGood = user.goal === "BUILD_MUSCLE" ? true : user.goal === "LOSE_FAT" ? false : null;
  const loggedToday = !!entries[today];

  // Năng lượng 30 ngày: cơ thể (ước tính từ cân gần nhất) + buổi tập trong ngày.
  // caloriesOut = calo BUỔI TẬP đọc từ đồng hồ → thay phần buổi tập ước tính (không thay cả ngày).
  const weightOn = (d: Date) => [...weights].reverse().find((w) => w.date <= d)?.kg ?? weights[0]?.kg ?? null;
  const energy: Record<string, DayEnergyHint> = {};
  const detail: Record<string, DayEnergy> = {};
  for (let t = since30.getTime(); t <= todayUtc.getTime(); t += DAY) {
    const d = new Date(t);
    const kg = weightOn(d);
    if (kg == null) continue;
    const est = dayEnergy(user, kg, user.goal, sessions.filter((s) => s.date.getTime() === t).map((s) => ({ ...s, cardio: s.sets })));
    if (!est) continue;
    const burn = est.base + (entries[iso(d)]?.caloriesOut ?? est.workout);
    energy[iso(d)] = { burn, target: Math.round((burn + (user.goal ? GOAL_ADJUST[user.goal].kcal : 0)) / 10) * 10 };
    detail[iso(d)] = est;
  }
  const missing = missingForBmr(user, latest?.kg ?? null);
  const eTodayHint = energy[today];
  const eToday = detail[today];
  // Calo nạp của một ngày: tổng từ nhật ký món ăn (AC-15) được ưu tiên;
  // chưa ghi món nào thì mới dùng con số gõ tay ở DailyCalorie.caloriesIn.
  const eatenOn = (d: Date) => foodKcal.get(d.getTime()) ?? entries[iso(d)]?.caloriesIn ?? null;
  const eaten = eatenOn(todayUtc);
  const eat7 = [...new Set([...calories.map((c) => c.date.getTime()), ...foodKcal.keys()])]
    .filter((t) => todayUtc.getTime() - t < 7 * DAY)
    .sort((a, b) => b - a)
    .flatMap((t) => {
      const d = new Date(t);
      const v = eatenOn(d);
      return v == null ? [] : [{ date: d, eaten: v, burn: energy[iso(d)]?.burn ?? null }];
    });

  // Giấc ngủ: đêm gần nhất + 7 ngày gần đây
  const lastSleep = sleeps.at(-1) ?? null;
  const sleep7 = sleeps.filter((s) => todayUtc.getTime() - s.date.getTime() < 7 * DAY);
  const avgSleep = sleep7.length ? Math.round(sleep7.reduce((t, s) => t + s.minutes, 0) / sleep7.length) : 0;

  // Số đo: giá trị gần nhất + thay đổi so với lần đầu
  const measures = MEASURES.map(([key, label]) => {
    const vals = metrics.filter((m) => m[key] != null).map((m) => ({ date: m.date, v: m[key] as number }));
    return { key, label, first: vals[0], last: vals.at(-1) };
  });
  const hasMeasures = measures.some((m) => m.last);
  const lastMeasured = measures.reduce<Date | null>((d, m) => (m.last && (!d || m.last.date > d) ? m.last.date : d), null);

  const logDays = Object.keys(entries).sort().reverse();

  return (
    <div className="space-y-4">
      {/* Đầu trang */}
      <header className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-lg font-semibold text-primary" aria-hidden>
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold text-gray-900">{user.name}</h1>
          <Link href="/onboarding" className="text-[13px] text-gray-600">
            {user.goal ? GOAL_LABEL[user.goal] : "Chưa đặt mục tiêu"} <span className="text-primary">· đổi</span>
          </Link>
        </div>
        <Link
          href="/me/profile"
          aria-label="Hồ sơ"
          className="flex size-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
            <circle cx="12" cy="12" r="3" />
            <path
              d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </header>

      {/* Thẻ chính: cân nặng */}
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-gray-600">Cân nặng{latest && ` · ${dm(latest.date)}`}</p>
            <p className="text-4xl font-semibold text-gray-900">
              {latest ? n1(latest.kg) : "—"} <span className="text-lg font-medium text-gray-500">kg</span>
            </p>
          </div>
          {bmi && (
            <p className="pb-1 text-right text-[12px] text-gray-600">
              BMI <span className="font-semibold text-gray-900">{n1(bmi)}</span>
              <span className="block">{bmi < 18.5 ? "thiếu cân" : bmi < 23 ? "bình thường" : bmi < 25 ? "thừa cân" : "béo phì"}</span>
            </p>
          )}
        </div>
        {latest && (
          <div className="flex flex-wrap gap-2">
            <DeltaChip label="7 ngày" delta={weekAgo ? latest.kg - weekAgo.kg : null} upIsGood={upIsGood} />
            <DeltaChip label="Từ đầu" delta={start != null ? latest.kg - start : null} upIsGood={upIsGood} />
          </div>
        )}
        <TrendChart bare title="Cân nặng" unit="kg" points={weights.map((w) => ({ date: iso(w.date), value: w.kg }))} today={today} />
        <Link
          href={`/me?log=${today}`}
          scroll={false}
          className={`flex min-h-12 items-center justify-center gap-1.5 rounded-md text-sm font-semibold ${
            loggedToday ? "border border-primary text-primary" : "bg-primary text-white active:bg-primary-600"
          }`}
        >
          {loggedToday ? "Sửa số hôm nay" : "+ Ghi cân nặng hôm nay"}
        </Link>
      </section>

      {/* Năng lượng hôm nay */}
      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">Hôm nay nên ăn</h2>
          {eTodayHint && <span className="text-[12px] text-gray-500">ước tính ±10%</span>}
        </div>
        {eTodayHint && eToday ? (
          <>
            <p className="text-2xl font-semibold text-gray-900">
              ~{kcal(eTodayHint.target)} <span className="text-sm font-medium text-gray-500">kcal</span>
            </p>
            <div
              className="h-2 overflow-hidden rounded-full bg-primary-100"
              role="meter"
              aria-label="Đã ăn so với mục tiêu"
              aria-valuemin={0}
              aria-valuemax={eTodayHint.target}
              aria-valuenow={eaten ?? 0}
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, ((eaten ?? 0) / eTodayHint.target) * 100)}%` }} />
            </div>
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="text-gray-700">
                {eaten != null ? (
                  <>
                    Đã ăn <b className="text-gray-900">{kcal(eaten)}</b> ·{" "}
                    {eaten < eTodayHint.target ? `còn ~${kcal(eTodayHint.target - eaten)}` : `vượt ${kcal(eaten - eTodayHint.target)}`}
                  </>
                ) : (
                  "Chưa ghi đã ăn"
                )}
              </span>
              <Link href="/nutrition" className="inline-flex min-h-9 items-center font-medium text-primary">
                {eaten != null ? "Xem bữa ăn" : "+ Ghi món"}
              </Link>
            </div>
            <p className="text-[12px] text-gray-500">
              {(() => {
                const watch = entries[today]?.caloriesOut;
                const workout = watch ?? eToday.workout;
                return `Đốt ~${kcal(eTodayHint.burn)}: cơ thể ${kcal(eToday.base)}${workout ? ` + tập ${kcal(workout)}${watch != null ? " (đồng hồ)" : ""}` : ""}`;
              })()}
              {user.goal && ` · ${GOAL_ADJUST[user.goal].text}`}
            </p>
            {eat7.length > 0 && (
              <details className="group border-t border-gray-100 pt-1">
                <summary className="flex min-h-10 cursor-pointer list-none items-center text-[13px] font-medium text-primary">
                  <span className="group-open:hidden">Xem 7 ngày qua</span>
                  <span className="hidden group-open:inline">Ẩn 7 ngày qua</span>
                </summary>
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="text-[11px] uppercase tracking-wide text-gray-500">
                      <th className="py-1 text-left font-medium">Ngày</th>
                      <th className="py-1 text-right font-medium">Đã ăn</th>
                      <th className="py-1 text-right font-medium">Đốt</th>
                      <th className="py-1 text-right font-medium">Chênh</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {eat7.map((r) => {
                      const net = r.burn != null ? r.eaten - r.burn : null;
                      return (
                        <tr key={iso(r.date)} className="border-t border-gray-50">
                          <td className="py-1.5 text-gray-700">{dm(r.date)}</td>
                          <td className="py-1.5 text-right text-gray-900">{kcal(r.eaten)}</td>
                          <td className="py-1.5 text-right text-gray-600">{r.burn == null ? "—" : `~${kcal(r.burn)}`}</td>
                          <td className="py-1.5 text-right font-medium text-gray-900">{net == null ? "—" : `${net > 0 ? "+" : ""}${kcal(net)}`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </details>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] text-gray-700">
              Thêm <b>{missing.join(", ")}</b> để app gợi ý nên ăn bao nhiêu mỗi ngày.
            </p>
            <Link
              href={missing.length === 1 && missing[0] === "cân nặng" ? `/me?log=${today}` : "/me/profile"}
              scroll={false}
              className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-primary px-3 text-sm font-medium text-white"
            >
              {missing.length === 1 && missing[0] === "cân nặng" ? "Ghi cân" : "Điền hồ sơ"}
            </Link>
          </div>
        )}
      </section>

      {/* Giấc ngủ (AC-20) */}
      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">Giấc ngủ</h2>
          {sleep7.length > 0 && (
            <span className="text-[12px] text-gray-500">TB 7 ngày {formatSleep(avgSleep)}</span>
          )}
        </div>
        {lastSleep ? (
          <>
            <p className="text-2xl font-semibold text-gray-900">
              {formatSleep(lastSleep.minutes)}{" "}
              <span className="text-sm font-medium text-gray-500">
                · {sleepVerdict(lastSleep.minutes).text}
              </span>
            </p>
            <p className="text-[13px] text-gray-600">
              Đêm {dm(lastSleep.date)}
              {lastSleep.bedTime && lastSleep.wakeTime && ` · ${lastSleep.bedTime}–${lastSleep.wakeTime}`}
              {lastSleep.quality && ` · ${QUALITY_LABEL[lastSleep.quality]}`}
            </p>
            {sleep7.length > 1 && (
              <ul className="flex items-end gap-1 pt-1" aria-hidden>
                {sleep7.map((s) => (
                  <li
                    key={iso(s.date)}
                    title={`${dm(s.date)}: ${formatSleep(s.minutes)}`}
                    className="flex-1 rounded-t bg-primary-200"
                    style={{ height: `${Math.max(6, Math.min(48, (s.minutes / 540) * 48))}px` }}
                  />
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-[13px] text-gray-600">
            Chưa ghi giấc ngủ. Ghi giờ đi ngủ và giờ dậy để thấy mình ngủ đủ hay không.
          </p>
        )}
        <Link href={`/me?log=${today}`} scroll={false} className="inline-flex min-h-10 items-center text-[13px] font-medium text-primary">
          + Ghi giấc ngủ đêm qua
        </Link>
      </section>

      {/* Số đo vòng — lưới ô nhỏ */}
      <section className="space-y-2 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-900">Số đo (cm)</h2>
          {lastMeasured && <span className="text-[12px] text-gray-500">đo lần cuối {dm(lastMeasured)}</span>}
        </div>
        {hasMeasures ? (
          <dl className="grid grid-cols-3 gap-2">
            {measures.map((m) => {
              const d = m.last && m.first ? m.last.v - m.first.v : null;
              return (
                <div key={m.key} className="rounded-md bg-gray-50 px-2.5 py-2">
                  <dt className="text-[12px] text-gray-600">{m.label}</dt>
                  <dd className="text-base font-semibold text-gray-900">{m.last ? n1(m.last.v) : "—"}</dd>
                  <dd className="text-[11px] text-gray-500">
                    {d == null ? " " : Math.abs(d) < 0.05 ? "không đổi" : `${d > 0 ? "▲ +" : "▼ "}${n1(d)} từ đầu`}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-[13px] text-gray-600">Đo eo, ngực, tay, đùi mỗi tuần một lần để thấy thay đổi mà cân nặng không cho thấy.</p>
        )}
        <Link href={`/me?log=${today}&do=measures`} scroll={false} className="inline-flex min-h-10 items-center text-[13px] font-medium text-primary">
          + Cập nhật số đo
        </Link>
      </section>

      {/* Nhật ký */}
      {logDays.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">Nhật ký</h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {logDays.slice(0, 7).map((d) => (
              <LogRow key={d} day={d} e={entries[d]} prevKg={prevWeight(weights, d)} upIsGood={upIsGood} foodKcal={foodKcal.get(Date.parse(`${d}T00:00:00Z`)) ?? null} />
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
                  <LogRow key={d} day={d} e={entries[d]} prevKg={prevWeight(weights, d)} upIsGood={upIsGood} foodKcal={foodKcal.get(Date.parse(`${d}T00:00:00Z`)) ?? null} />
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      {logDate && (
        <LogSheet
          key={logDate}
          date={logDate}
          entries={entries}
          energy={energy}
          today={today}
          openMeasures={one(sp.do) === "measures"}
        />
      )}
    </div>
  );
}

/** Cân nặng của lần cân ngay trước ngày `day`. */
function prevWeight(weights: { date: Date; kg: number }[], day: string) {
  return [...weights].reverse().find((w) => iso(w.date) < day)?.kg ?? null;
}

function DeltaChip({ label, delta, upIsGood }: { label: string; delta: number | null; upIsGood: boolean | null }) {
  if (delta == null) return null;
  const flat = Math.abs(delta) < 0.05;
  const good = flat || upIsGood == null ? null : delta > 0 === upIsGood;
  const tone = good == null ? "bg-gray-50 text-gray-700" : good ? "bg-success-bg text-success" : "bg-warning-bg text-warning";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${tone}`}>
      <span className="font-normal opacity-80">{label}</span>
      {flat ? "= 0 kg" : `${delta > 0 ? "▲ +" : "▼ "}${n1(delta)} kg`}
    </span>
  );
}

function LogRow({ day, e, prevKg, upIsGood, foodKcal }: { day: string; e: DayEntry; prevKg: number | null; upIsGood: boolean | null; foodKcal: number | null }) {
  const date = new Date(`${day}T00:00:00Z`);
  const delta = e.weightKg != null && prevKg != null ? e.weightKg - prevKg : null;
  const flat = delta != null && Math.abs(delta) < 0.05;
  const good = delta == null || flat || upIsGood == null ? null : delta > 0 === upIsGood;
  const extras = [
    e.sleepMinutes ? `😴 ${formatSleep(e.sleepMinutes)}` : null,
    MEASURES.some(([k]) => e[k] != null) && "📏 số đo",
    (foodKcal ?? e.caloriesIn) != null && `🍽 ${kcal((foodKcal ?? e.caloriesIn)!)} kcal`,
  ].filter(Boolean);

  return (
    <li>
      <Link
        href={`/me?log=${day}`}
        scroll={false}
        aria-label={`Sửa ngày ${dm(date)}`}
        className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-gray-50"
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
