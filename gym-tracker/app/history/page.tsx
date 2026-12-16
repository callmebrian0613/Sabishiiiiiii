import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { formatPace } from "@/lib/format";
import { WEEKDAY_SHORT } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { formatMinutes, sessionStats, totals, type SessionStats } from "@/lib/session-stats";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Lịch sử · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const setSelect = {
  weightKg: true,
  reps: true,
  durationSec: true,
  distanceM: true,
  restSec: true,
  exercise: { select: { kind: true } },
} as const;

// AC-8 — xem theo THÁNG: lịch + thống kê tháng + danh sách buổi của tháng đó.
// 1 năm ~300 buổi vẫn chỉ là 12 màn hình, chuyển tháng bằng ‹ ›.
export default function HistoryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-base font-semibold text-gray-900">Lịch sử tập</h1>
        <Link href="/progress" className="text-[13px] font-medium text-primary">
          Xem tiến độ →
        </Link>
      </div>
      <Suspense fallback={<div className="h-[560px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <History searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type SessionRow = {
  startedAt: Date | null;
  createdAt: Date;
  endedAt: Date | null;
  sets: {
    weightKg: number | null;
    reps: number | null;
    durationSec: number | null;
    distanceM: number | null;
    restSec: number | null;
    exercise: { kind: string };
  }[];
};

const statsOf = (s: SessionRow) =>
  sessionStats({ ...s, sets: s.sets.map((x) => ({ ...x, cardio: x.exercise.kind === "CARDIO" })) });

const ym = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
const utcDay = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

async function History({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const now = new Date();
  const thisY = now.getFullYear();
  const thisM = now.getMonth() + 1;

  // ?month=YYYY-MM, mặc định tháng hiện tại, không cho đi quá tháng hiện tại
  const raw = (await searchParams).month;
  const match = (Array.isArray(raw) ? raw[0] : raw)?.match(/^(\d{4})-(\d{2})$/);
  let y = match ? Number(match[1]) : thisY;
  let m = match ? Number(match[2]) : thisM;
  if (m < 1 || m > 12 || y * 12 + m > thisY * 12 + thisM) {
    y = thisY;
    m = thisM;
  }
  const isCurrent = y === thisY && m === thisM;
  const prev = m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
  const next = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const [monthRows, prevRows, plan, first] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId: CURRENT_USER_ID, date: { gte: utcDay(y, m, 1), lte: utcDay(y, m, daysInMonth) } },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      include: { planDay: { select: { label: true } }, sets: { select: setSelect } },
    }),
    prisma.workoutSession.findMany({
      where: {
        userId: CURRENT_USER_ID,
        date: { gte: utcDay(prev.y, prev.m, 1), lt: utcDay(y, m, 1) },
        endedAt: { not: null },
      },
      include: { sets: { select: setSelect } },
    }),
    prisma.workoutPlan.findFirst({
      where: { userId: CURRENT_USER_ID, active: true },
      orderBy: { createdAt: "desc" },
      select: { planDays: { select: { dayOfWeek: true, restDay: true } } },
    }),
    prisma.workoutSession.findFirst({ where: { userId: CURRENT_USER_ID }, orderBy: { date: "asc" }, select: { date: true } }),
  ]);

  const monthStats = totals(monthRows.map(statsOf));
  const prevStats = totals(prevRows.map(statsOf));

  // Ngày "bỏ lỡ": ngày tập theo plan hiện tại, đã qua, từ buổi đầu tiên trở đi, không có buổi nào
  const trainingDow = new Set(plan?.planDays.filter((d) => !d.restDay).map((d) => d.dayOfWeek));
  const todayUtc = utcDay(thisY, thisM, now.getDate());
  const byDay = new Map<number, (typeof monthRows)[number][]>();
  for (const s of monthRows) byDay.set(s.date.getUTCDate(), [...(byDay.get(s.date.getUTCDate()) ?? []), s]);
  const isMissed = (d: number) => {
    const date = utcDay(y, m, d);
    const dow = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
    return !byDay.get(d)?.length && date < todayUtc && trainingDow.has(dow) && !!first && date >= first.date;
  };
  const missedCount = Array.from({ length: daysInMonth }, (_, i) => i + 1).filter(isMissed).length;

  return (
    <div className="space-y-4">
      {/* ‹ Tháng › */}
      <nav aria-label="Chọn tháng" className="flex items-center justify-between">
        <Link
          href={`/history?month=${ym(prev.y, prev.m)}`}
          replace
          scroll={false}
          aria-label={`Tháng ${prev.m}/${prev.y}`}
          className="flex size-11 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700"
        >
          <Chevron dir="left" />
        </Link>
        <div className="text-center">
          <h2 className="text-base font-semibold text-gray-900">
            Tháng {m}/{y}
          </h2>
          {!isCurrent && (
            <Link href="/history" replace scroll={false} className="text-[13px] font-medium text-primary">
              Về tháng này
            </Link>
          )}
        </div>
        {isCurrent ? (
          <span className="size-11" aria-hidden />
        ) : (
          <Link
            href={next.y === thisY && next.m === thisM ? "/history" : `/history?month=${ym(next.y, next.m)}`}
            replace
            scroll={false}
            aria-label={`Tháng ${next.m}/${next.y}`}
            className="flex size-11 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-700"
          >
            <Chevron dir="right" />
          </Link>
        )}
      </nav>

      <MonthStats now={monthStats} prev={prevStats} prevLabel={`tháng ${prev.m}`} missed={missedCount} />

      {/* Lịch */}
      <section aria-label={`Lịch tập tháng ${m}/${y}`} className="rounded-lg border border-gray-100 bg-white p-3">
        <div className="grid grid-cols-7 text-center text-[11px] font-medium text-gray-500" aria-hidden>
          {WEEKDAY_SHORT.map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <ol className="grid grid-cols-7 gap-y-1">
          {/* ô trống trước ngày 1 (tuần bắt đầu Thứ 2) */}
          {Array.from({ length: (utcDay(y, m, 1).getUTCDay() + 6) % 7 }, (_, i) => (
            <li key={`pad-${i}`} aria-hidden />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1;
            const date = utcDay(y, m, d);
            const sessions = byDay.get(d) ?? [];
            const done = sessions.find((s) => s.endedAt);
            const open = sessions.find((s) => !s.endedAt);
            const isToday = date.getTime() === todayUtc.getTime();
            const missed = isMissed(d);

            const label = `Ngày ${d}/${m}${done ? ": đã tập" : open ? ": đang tập" : missed ? ": bỏ lỡ" : isToday ? ": hôm nay" : ""}`;
            const circle = done
              ? "bg-primary text-white font-semibold"
              : open
                ? "border-2 border-primary text-primary font-semibold"
                : isToday
                  ? "border-2 border-gray-400 text-gray-900 font-semibold"
                  : date > todayUtc
                    ? "text-gray-300"
                    : "text-gray-700";
            const inner = (
              <>
                <span className={`flex size-9 items-center justify-center rounded-full text-sm ${circle}`}>{d}</span>
                {/* chấm nhỏ = ngày tập theo plan mà không tập */}
                <span className={`mt-0.5 size-1.5 rounded-full ${missed ? "bg-gray-400" : "bg-transparent"}`} aria-hidden />
              </>
            );
            const target = done ?? open;
            return (
              <li key={d} className="flex justify-center">
                {target ? (
                  <Link
                    href={`/session/${target.id}`}
                    aria-label={`${label}${target.planDay?.label ? ` — ${target.planDay.label}` : ""}`}
                    className="flex min-h-11 w-full flex-col items-center rounded-md pt-0.5 active:bg-gray-50"
                  >
                    {inner}
                  </Link>
                ) : (
                  <span aria-label={label} className="flex min-h-11 w-full flex-col items-center pt-0.5">
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {/* Chú thích — hình dạng + chữ, không chỉ dựa vào màu */}
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-gray-100 pt-2 text-[11px] text-gray-600">
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-full bg-primary" aria-hidden /> Đã tập
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-full border-2 border-primary" aria-hidden /> Đang tập
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-gray-400" aria-hidden /> Bỏ lỡ
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded-full border-2 border-gray-400" aria-hidden /> Hôm nay
          </li>
        </ul>
      </section>

      {/* Danh sách buổi của tháng (≤ ~31 dòng) */}
      {monthRows.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
          <p className="text-sm text-gray-700">Không có buổi tập nào trong tháng {m}.</p>
          {isCurrent && (
            <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
              Bắt đầu buổi tập hôm nay
            </Link>
          )}
        </div>
      ) : (
        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">
            {monthRows.length} buổi trong tháng
          </h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {monthRows.map((s) => (
              <SessionItem
                key={s.id}
                id={s.id}
                date={s.date}
                label={s.planDay?.label ?? null}
                startedAt={s.startedAt}
                stats={statsOf(s)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function MonthStats({
  now,
  prev,
  prevLabel,
  missed,
}: {
  now: ReturnType<typeof totals>;
  prev: ReturnType<typeof totals>;
  prevLabel: string;
  missed: number;
}) {
  const diff = now.sessions - prev.sessions;
  const km = (m: number) => (m ? `${+(m / 1000).toFixed(1)} km` : "—");
  return (
    <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
      {(prev.sessions > 0 || now.sessions > 0) && (
        <Chip tone={diff > 0 ? "success" : diff < 0 ? "warning" : "neutral"}>
          {diff > 0 ? "▲" : diff < 0 ? "▼" : "="}{" "}
          {diff === 0 ? `Bằng ${prevLabel}` : `${Math.abs(diff)} buổi ${diff > 0 ? "nhiều" : "ít"} hơn ${prevLabel}`}
        </Chip>
      )}
      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Buổi đã tập" value={String(now.sessions)} sub={`${prevLabel}: ${prev.sessions}`} />
        <Stat label="Thời gian" value={formatMinutes(now.minutes)} sub={`${prevLabel}: ${formatMinutes(prev.minutes)}`} />
        <Stat label="Ngày bỏ lỡ" value={String(missed)} sub="ngày tập theo plan mà không tập" />
        <Stat label="Cardio" value={km(now.cardioM)} sub={`${prevLabel}: ${km(prev.cardioM)}`} />
      </dl>
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <dt className="text-[13px] text-gray-600">{label}</dt>
      <dd className="text-lg font-semibold text-gray-900">{value}</dd>
      <dd className="text-[11px] text-gray-500">{sub}</dd>
    </div>
  );
}

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d={dir === "left" ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SessionItem({
  id,
  date,
  label,
  startedAt,
  stats,
}: {
  id: string;
  date: Date;
  label: string | null;
  startedAt: Date | null;
  stats: SessionStats;
}) {
  const inProgress = stats.minutes == null;
  const dow = (date.getUTCDay() + 6) % 7;
  const parts = [
    stats.minutes != null && formatMinutes(stats.minutes),
    stats.strengthSets > 0 && `${stats.strengthSets} set`,
    stats.cardioM > 0 && `${+(stats.cardioM / 1000).toFixed(1)} km · ${formatPace(stats.cardioPace)}`,
    stats.cardioM === 0 && stats.cardioSec > 0 && `cardio ${Math.round(stats.cardioSec / 60)} phút`,
  ].filter(Boolean);

  return (
    <li>
      <Link href={`/session/${id}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 active:bg-gray-50">
        <div
          className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-md ${
            inProgress ? "bg-primary-50 text-primary" : "bg-gray-50 text-gray-700"
          }`}
        >
          <span className="text-[10px] font-medium leading-none">{WEEKDAY_SHORT[dow]}</span>
          <span className="text-base font-semibold leading-tight">{date.getUTCDate()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <span className="truncate">{label ?? "Buổi tập"}</span>
            {inProgress && <Chip tone="primary">Đang tập</Chip>}
          </p>
          <p className="truncate text-xs text-gray-600">
            {inProgress
              ? `Bắt đầu ${(startedAt ?? date).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} · ${stats.strengthSets} set — chạm để tiếp tục`
              : parts.join(" · ") || "Không có set nào"}
          </p>
        </div>
        <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </li>
  );
}
