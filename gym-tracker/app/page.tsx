// Home — bản đầu: CTA onboarding khi chưa có plan, có plan thì hiện lịch hôm nay.
// AC-1 đầy đủ (bắt đầu buổi tập, trạng thái đã log…) làm ở roadmap bước 8.
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Chip } from "@/components/chip";
import { formatTarget } from "@/lib/format";
import { MUSCLE_LABEL, WEEKDAY_FULL, displayName } from "@/lib/labels";
import { StartSessionButton } from "@/components/session/start-session-button";
import { todayDateOnly, todayDayOfWeek } from "@/lib/plan";
import { getRecoveryNote } from "@/lib/recovery";
import { formatSleep } from "@/lib/sleep";
import { getTargets } from "@/lib/targets-data";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export default function Home() {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Today />
      </Suspense>
    </main>
  );
}

async function Today() {
  await connection();
  const now = new Date();
  const dow = todayDayOfWeek(now);
  const dateLabel = `${WEEKDAY_FULL[dow - 1]}, ${now.getDate()}/${now.getMonth() + 1}`;

  const userId = await getCurrentUserId();

  // Mỗi lượt đi-về database tốn hàng trăm mili giây, nên gom tối đa vào mỗi lượt.
  // Mục tiêu tuần không phụ thuộc giáo án → chạy song song ngay từ đầu.
  const [plan, targets] = await Promise.all([
    prisma.workoutPlan.findFirst({
      where: { userId, active: true },
      orderBy: { createdAt: "desc" },
      include: {
        planDays: {
          where: { dayOfWeek: dow },
          include: {
            exercises: {
              orderBy: { orderIdx: "asc" },
              include: { library: { select: { slug: true, name: true, nameVi: true, images: true } } },
            },
          },
        },
      },
    }),
    getTargets(userId, now),
  ]);

  if (!plan) {
    return (
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-5">
        <p className="text-[13px] text-gray-600">{dateLabel}</p>
        <h1 className="text-lg font-semibold text-gray-900">Chưa có lịch tập</h1>
        <p className="text-sm text-gray-700">Trả lời 4 câu hỏi ngắn để nhận plan phù hợp với level và thời gian của bạn.</p>
        <Link
          href="/onboarding"
          className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
        >
          Gợi ý plan cho tôi
        </Link>
        <Link href="/templates" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary">
          Tự chọn từ plan mẫu
        </Link>
      </section>
    );
  }

  const day = plan.planDays[0];
  const isRest = !day || day.restDay;

  const weekTarget = targets.find((t) => t.kind === "SESSIONS_PER_WEEK");

  // Lượt thứ hai: hai thứ này đều cần biết hôm nay tập nhóm cơ nào, nhưng
  // không cần nhau — nên đi chung một lượt.
  //   recovery    = nhắc hồi phục (AC-20)
  //   todaySession = buổi của hôm nay, đang dở → "Tiếp tục", xong → "Đã hoàn thành"
  const [recovery, todaySession] = await Promise.all([
    isRest ? null : getRecoveryNote(userId, day.muscleGroups, now),
    day && !isRest
      ? prisma.workoutSession.findFirst({
          where: { userId, planDayId: day.id, date: todayDateOnly(now) },
          orderBy: { createdAt: "desc" },
          include: { _count: { select: { sets: true } } },
        })
      : null,
  ]);
  const showRecovery = recovery && (recovery.overlap.length > 0 || recovery.shortSleep);

  return (
    <>
      <header>
        <p className="text-[13px] text-gray-600">{plan.name}</p>
        <h1 className="text-lg font-semibold text-gray-900">Hôm nay — {dateLabel}</h1>
      </header>

      {/* Mục tiêu số buổi/tuần (AC-13) — loại duy nhất có ý nghĩa ở màn "hôm nay tập gì" */}
      {weekTarget && (
        <Link href="/progress" className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white px-4 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[13px] text-gray-600">Tuần này</span>
              <span className="text-[13px] font-semibold text-gray-900">
                {weekTarget.current ?? 0}/{weekTarget.value} buổi
              </span>
            </span>
            <span
              className="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-100"
              role="meter"
              aria-label="Số buổi tập tuần này"
              aria-valuemin={0}
              aria-valuemax={weekTarget.value}
              aria-valuenow={weekTarget.current ?? 0}
            >
              <span
                className={`block h-full rounded-full ${weekTarget.progress.achieved ? "bg-success" : "bg-primary"}`}
                style={{ width: `${Math.max(2, weekTarget.progress.ratio * 100)}%` }}
              />
            </span>
          </span>
        </Link>
      )}

      {/* Nhắc hồi phục (AC-20) — chỉ nêu dữ kiện, không ra lệnh nghỉ */}
      {showRecovery && recovery && (
        <aside className="space-y-1 rounded-lg border border-gray-100 bg-pending-bg/40 px-4 py-3">
          <p className="text-[13px] font-semibold text-gray-900">Đáng lưu ý hôm nay</p>
          {recovery.overlap.length > 0 && (
            <p className="text-[13px] leading-relaxed text-gray-700">
              {recovery.overlap
                .map((o) => `${MUSCLE_LABEL[o.group]} mới tập ${o.daysAgo === 1 ? "hôm qua" : `${o.daysAgo} ngày trước`}`)
                .join(" · ")}
            </p>
          )}
          {recovery.shortSleep && recovery.sleepMinutes != null && (
            <p className="text-[13px] leading-relaxed text-gray-700">
              Đêm qua ngủ {formatSleep(recovery.sleepMinutes)} — cân nhắc giảm tạ hoặc giảm set.
            </p>
          )}
        </aside>
      )}

      {isRest ? (
        <section className="space-y-1 rounded-lg border border-gray-100 bg-white p-6 text-center">
          <p className="text-2xl" aria-hidden>
            💤
          </p>
          <p className="text-sm font-semibold text-gray-900">Nghỉ ngơi</p>
          <p className="text-[13px] text-gray-600">Cơ bắp phát triển trong lúc nghỉ. Hẹn gặp buổi sau!</p>
        </section>
      ) : (
        <section className="rounded-lg border border-gray-100 bg-white">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-100 p-4">
            <h2 className="mr-1 text-sm font-semibold text-gray-900">{day.label ?? "Buổi tập"}</h2>
            {day.muscleGroups.map((m) => (
              <Chip key={m} tone="primary">
                {MUSCLE_LABEL[m]}
              </Chip>
            ))}
          </div>
          {day.exercises.length === 0 && (
            <div className="space-y-2 p-4 text-center">
              <p className="text-sm text-gray-700">Hôm nay là ngày tập nhưng chưa có bài nào.</p>
              <Link
                href={`/plan/day/${dow}`}
                className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-white"
              >
                Thêm bài cho hôm nay
              </Link>
            </div>
          )}
          <ul className="divide-y divide-gray-100">
            {day.exercises.map((pe) => (
              <li key={pe.id}>
                <Link
                  href={`/exercise/${pe.library.slug}`}
                  className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-gray-50"
                >
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
                    {pe.library.images[0] && (
                      <Image src={pe.library.images[0]} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{displayName(pe.library)}</p>
                    <p className="text-xs text-gray-600">{formatTarget(pe)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {day.exercises.length > 0 && (
            <div className="border-t border-gray-100 p-4">
              {todaySession?.endedAt ? (
                <div className="flex items-center justify-between gap-3">
                  <Chip tone="success">✓ Đã hoàn thành · {todaySession._count.sets} set</Chip>
                  <Link
                    href={`/session/${todaySession.id}`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
                  >
                    Xem lại
                  </Link>
                </div>
              ) : (
                <StartSessionButton
                  planDayId={day.id}
                  resume={todaySession ? `Tiếp tục buổi tập · ${todaySession._count.sets} set` : undefined}
                />
              )}
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Link
          href="/plan"
          className="flex min-h-11 items-center justify-center rounded-md border border-primary text-sm font-medium text-primary"
        >
          Xem cả tuần
        </Link>
        <Link
          href={`/plan/day/${dow}`}
          className="flex min-h-11 items-center justify-center rounded-md border border-primary text-sm font-medium text-primary"
        >
          Sửa hôm nay
        </Link>
      </div>
    </>
  );
}
