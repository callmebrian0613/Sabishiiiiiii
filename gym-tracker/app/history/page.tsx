import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { formatPace } from "@/lib/format";
import { WEEKDAY_SHORT } from "@/lib/labels";
import { mondayOfThisWeek } from "@/lib/plan";
import { prisma } from "@/lib/prisma";
import { formatMinutes, formatVolume, sessionStats, totals, type SessionStats } from "@/lib/session-stats";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Lịch sử · Gym Tracker" };

const PAGE_SIZE = 20;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const setSelect = {
  weightKg: true,
  reps: true,
  durationSec: true,
  distanceM: true,
  restSec: true,
  exercise: { select: { kind: true } },
} as const;

// AC-8: danh sách buổi đã tập + thống kê tuần; chạm 1 buổi để xem lại chi tiết
export default function HistoryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <h1 className="text-base font-semibold text-gray-900">Lịch sử tập</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <History searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

type SessionRow = {
  startedAt: Date | null;
  createdAt: Date;
  endedAt: Date | null;
  sets: { weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null; restSec: number | null; exercise: { kind: string } }[];
};

const statsOf = (s: SessionRow) =>
  sessionStats({ ...s, sets: s.sets.map((x) => ({ ...x, cardio: x.exercise.kind === "CARDIO" })) });

async function History({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).page;
  const page = Math.max(1, Number(Array.isArray(raw) ? raw[0] : raw) || 1);

  const thisMonday = mondayOfThisWeek();
  const lastMonday = new Date(thisMonday);
  lastMonday.setUTCDate(lastMonday.getUTCDate() - 7);

  const [rows, weekRows] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId: CURRENT_USER_ID },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1, // +1 để biết còn trang sau
      include: { planDay: { select: { label: true } }, sets: { select: setSelect } },
    }),
    prisma.workoutSession.findMany({
      where: { userId: CURRENT_USER_ID, date: { gte: lastMonday }, endedAt: { not: null } },
      include: { sets: { select: setSelect } },
    }),
  ]);

  const hasMore = rows.length > PAGE_SIZE;
  const list = rows.slice(0, PAGE_SIZE);

  if (list.length === 0 && page === 1) {
    return (
      <div className="space-y-3 rounded-lg border border-gray-100 bg-white p-6 text-center">
        <p className="text-2xl" aria-hidden>
          📒
        </p>
        <p className="text-sm font-semibold text-gray-900">Chưa có buổi tập nào</p>
        <p className="text-[13px] text-gray-600">Bắt đầu buổi tập đầu tiên từ trang Hôm nay.</p>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-white">
          Về trang Hôm nay
        </Link>
      </div>
    );
  }

  const thisWeek = totals(weekRows.filter((s) => s.date >= thisMonday).map(statsOf));
  const lastWeek = totals(weekRows.filter((s) => s.date < thisMonday).map(statsOf));

  // Gom theo tháng
  const groups = new Map<string, typeof list>();
  for (const s of list) {
    const key = `Tháng ${s.date.getUTCMonth() + 1}/${s.date.getUTCFullYear()}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }

  return (
    <div className="space-y-5">
      {page === 1 && <WeekCard now={thisWeek} prev={lastWeek} />}

      {[...groups].map(([month, sessions]) => (
        <section key={month} className="space-y-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">{month}</h2>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-lg border border-gray-100 bg-white">
            {sessions.map((s) => (
              <SessionItem key={s.id} id={s.id} date={s.date} label={s.planDay?.label ?? null} startedAt={s.startedAt} stats={statsOf(s)} />
            ))}
          </ul>
        </section>
      ))}

      {(hasMore || page > 1) && (
        <nav aria-label="Phân trang" className="flex justify-between pb-2">
          {page > 1 ? (
            <Link href={page === 2 ? "/history" : `/history?page=${page - 1}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
              ← Mới hơn
            </Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={`/history?page=${page + 1}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
              Cũ hơn →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

function WeekCard({ now, prev }: { now: ReturnType<typeof totals>; prev: ReturnType<typeof totals> }) {
  const diff = now.sessions - prev.sessions;
  return (
    <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">Tuần này</h2>
        {prev.sessions > 0 || now.sessions > 0 ? (
          <Chip tone={diff > 0 ? "success" : diff < 0 ? "warning" : "neutral"}>
            {diff === 0 ? "Bằng tuần trước" : `${diff > 0 ? `+${diff}` : diff} buổi so với tuần trước`}
          </Chip>
        ) : null}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Buổi đã tập" value={String(now.sessions)} sub={`tuần trước ${prev.sessions}`} />
        <Stat label="Thời gian" value={formatMinutes(now.minutes)} sub={`tuần trước ${formatMinutes(prev.minutes)}`} />
        <Stat label="Khối lượng tạ" value={formatVolume(now.volumeKg)} sub={`tuần trước ${formatVolume(prev.volumeKg)}`} />
        <Stat
          label="Cardio"
          value={now.cardioM ? `${+(now.cardioM / 1000).toFixed(1)} km` : "—"}
          sub={`tuần trước ${prev.cardioM ? `${+(prev.cardioM / 1000).toFixed(1)} km` : "—"}`}
        />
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
    stats.volumeKg > 0 && formatVolume(stats.volumeKg),
    stats.cardioM > 0 && `${+(stats.cardioM / 1000).toFixed(1)} km · ${formatPace(stats.cardioPace)}`,
    stats.cardioM === 0 && stats.cardioSec > 0 && `cardio ${Math.round(stats.cardioSec / 60)} phút`,
  ].filter(Boolean);

  return (
    <li>
      <Link href={`/session/${id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-gray-50">
        <div className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-md ${inProgress ? "bg-primary-50 text-primary" : "bg-gray-50 text-gray-700"}`}>
          <span className="text-[11px] font-medium">{WEEKDAY_SHORT[dow]}</span>
          <span className="text-base font-semibold leading-none">{date.getUTCDate()}</span>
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
