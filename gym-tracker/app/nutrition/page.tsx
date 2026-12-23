import type { MealSlot } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FoodPickRow } from "@/components/nutrition/food-pick-row";
import { LoggedRow } from "@/components/nutrition/logged-row";
import { PhotoEstimate } from "@/components/nutrition/photo-estimate";
import { QuickAddForm } from "@/components/nutrition/quick-add-form";
import { Sheet } from "@/components/nutrition/sheet";
import { WaterCard } from "@/components/nutrition/water-card";
import { isAiConfigured } from "@/lib/ai/food-vision";
import { dayEnergy, GOAL_ADJUST } from "@/lib/energy";
import {
  bySlot,
  getDayFoods,
  MEAL_ICON,
  MEAL_LABEL,
  MEAL_SLOTS,
  proteinTarget,
  searchFoods,
  totals,
} from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/user";

export const metadata: Metadata = { title: "Ăn uống · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function NutritionPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <Nutrition searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const kcal = (v: number) => Math.round(v).toLocaleString("vi-VN");
const WEEKDAY = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

function isSlot(v: string): v is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(v);
}

async function Nutrition({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const today = iso(todayUtc);

  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  // ?d=YYYY-MM-DD — xem lại ngày trước; không cho ngày tương lai
  const dParam = one(sp.d);
  const dateStr = dParam && /^\d{4}-\d{2}-\d{2}$/.test(dParam) && dParam <= today ? dParam : today;
  const date = new Date(`${dateStr}T00:00:00.000Z`);

  const userId = await getCurrentUserId();
  const [user, lastWeight, daySessions, foods, cal] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.bodyMetric.findFirst({
      where: { userId, weightKg: { not: null }, date: { lte: date } },
      orderBy: { date: "desc" },
      select: { weightKg: true },
    }),
    prisma.workoutSession.findMany({
      where: { userId, date, endedAt: { not: null } },
      select: {
        startedAt: true,
        endedAt: true,
        sets: {
          where: { exercise: { kind: "CARDIO" } },
          select: { durationSec: true, distanceM: true, caloriesBurned: true },
        },
      },
    }),
    getDayFoods(userId, date),
    prisma.dailyCalorie.findUnique({ where: { userId_date: { userId, date } } }),
  ]);

  const weightKg = lastWeight?.weightKg ?? null;
  const eaten = totals(foods);
  const meals = bySlot(foods);

  // Mục tiêu nạp của ngày: cùng công thức với tab "Tôi".
  // caloriesOut = calo buổi tập đọc từ đồng hồ → thay phần buổi tập app ước tính.
  const est = weightKg == null ? null : dayEnergy(user, weightKg, user.goal, daySessions.map((s) => ({ ...s, cardio: s.sets })));
  const burn = est ? est.base + (cal?.caloriesOut ?? est.workout) : null;
  const target = burn == null ? null : Math.round((burn + (user.goal ? GOAL_ADJUST[user.goal].kcal : 0)) / 10) * 10;
  const pTarget = proteinTarget(weightKg);

  const left = target == null ? null : target - eaten.kcal;
  const pct = target == null ? 0 : Math.min(100, Math.round((eaten.kcal / target) * 100));

  // Điều hướng ngày
  const prevDay = iso(new Date(date.getTime() - DAY));
  const nextDay = date.getTime() + DAY <= todayUtc.getTime() ? iso(new Date(date.getTime() + DAY)) : null;
  const dayLabel =
    dateStr === today
      ? "Hôm nay"
      : dateStr === iso(new Date(todayUtc.getTime() - DAY))
        ? "Hôm qua"
        : `${WEEKDAY[date.getUTCDay()]}, ${date.getUTCDate()}/${date.getUTCMonth() + 1}`;

  const backTo = `/nutrition?d=${dateStr}`;

  // ?add=SLOT mở sheet chọn món; &q= là từ khóa tìm
  const addParam = one(sp.add);
  const addSlot = addParam && isSlot(addParam) ? addParam : null;
  const q = one(sp.q) ?? "";
  const aiOn = isAiConfigured();
  const results = addSlot ? await searchFoods(userId, q) : [];

  return (
    <>
      {/* Đầu trang: chọn ngày */}
      <header className="flex items-center justify-between gap-2">
        <Link
          href={`/nutrition?d=${prevDay}`}
          aria-label="Ngày trước"
          className="flex size-11 items-center justify-center rounded-lg text-gray-600"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="text-base font-semibold text-gray-900">{dayLabel}</h1>
        {nextDay ? (
          <Link
            href={`/nutrition?d=${nextDay}`}
            aria-label="Ngày sau"
            className="flex size-11 items-center justify-center rounded-lg text-gray-600"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        ) : (
          <span className="size-11" aria-hidden />
        )}
      </header>

      {/* Thẻ tổng: đã ăn / mục tiêu */}
      <section className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
        <div className="flex items-end justify-between gap-2">
          <p className="text-3xl font-semibold text-gray-900">
            {kcal(eaten.kcal)} <span className="text-base font-medium text-gray-500">kcal đã ăn</span>
          </p>
        </div>

        {target != null ? (
          <>
            <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`Đã ăn ${pct}% mục tiêu`}>
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-[13px] text-gray-600">
              Mục tiêu hôm nay ~{kcal(target)} kcal ·{" "}
              {left != null && left >= 0 ? (
                <span className="font-medium text-gray-900">còn {kcal(left)} kcal</span>
              ) : (
                <span className="font-medium text-warning">vượt {kcal(Math.abs(left ?? 0))} kcal</span>
              )}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-gray-600">
            Chưa đủ thông tin để ước tính mục tiêu.{" "}
            <Link href="/me/profile" className="font-medium text-primary">
              Điền hồ sơ
            </Link>{" "}
            (giới tính, năm sinh, chiều cao) và ghi cân nặng.
          </p>
        )}

        {/* Ba chất chính */}
        <dl className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-3">
          <Macro label="Đạm" value={eaten.proteinG} target={pTarget} />
          <Macro label="Tinh bột" value={eaten.carbG} target={null} />
          <Macro label="Béo" value={eaten.fatG} target={null} />
        </dl>

        <p className="text-[12px] leading-relaxed text-gray-500">
          Số liệu món ăn là ước tính — món nấu sẵn dao động nhiều giữa các quán. Dùng để thấy xu hướng, không phải con số
          chính xác.
        </p>
      </section>

      {/* Từng bữa */}
      {meals.map(({ slot, items, total }) => (
        <section key={slot} className="rounded-lg border border-gray-100 bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900">
              <span aria-hidden>{MEAL_ICON[slot]}</span> {MEAL_LABEL[slot]}
            </h2>
            {items.length > 0 && <span className="text-[13px] tabular-nums text-gray-600">{kcal(total.kcal)} kcal</span>}
          </div>

          {items.length > 0 && (
            <ul className="mt-1">
              {items.map((item) => (
                <LoggedRow key={item.id} item={item} />
              ))}
            </ul>
          )}

          <Link
            href={`/nutrition?d=${dateStr}&add=${slot}`}
            scroll={false}
            className="mt-2 flex min-h-11 items-center text-[14px] font-medium text-primary"
          >
            + Thêm món
          </Link>
        </section>
      ))}

      <WaterCard date={dateStr} waterMl={cal?.waterMl ?? null} />

      <div className="h-16" aria-hidden />

      {/* Sheet chọn món */}
      {addSlot && (
        <Sheet title={`Thêm vào ${MEAL_LABEL[addSlot].toLowerCase()}`} backTo={backTo}>
          {/* Chụp ảnh để AI ước tính (AC-16). Chưa cấu hình API key thì ẩn hẳn. */}
          {aiOn && (
            <div className="mb-3 border-b border-gray-100 pb-3">
              <PhotoEstimate date={dateStr} slot={addSlot} backTo={backTo} />
            </div>
          )}

          <form method="get" action="/nutrition" className="mb-3 flex gap-2">
            <input type="hidden" name="d" value={dateStr} />
            <input type="hidden" name="add" value={addSlot} />
            <label className="flex-1">
              <span className="sr-only">Tìm món</span>
              <input
                name="q"
                type="search"
                defaultValue={q}
                placeholder="Tìm món: phở, cơm, ức gà…"
                className="min-h-11 w-full rounded-lg border border-gray-200 px-3 text-base text-gray-900"
              />
            </label>
            <button
              type="submit"
              className="min-h-11 shrink-0 rounded-lg border border-gray-200 px-4 text-[15px] font-medium text-gray-700"
            >
              Tìm
            </button>
          </form>

          {!q && <p className="mb-2 text-[13px] text-gray-600">Món chú hay ghi gần đây:</p>}

          {results.length > 0 ? (
            <ul className="mb-3">
              {results.map((f) => (
                <FoodPickRow
                  key={f.id}
                  food={{
                    id: f.id,
                    name: f.name,
                    servingLabel: f.servingLabel,
                    kcal: f.kcal,
                    proteinG: f.proteinG,
                    source: f.source,
                  }}
                  date={dateStr}
                  slot={addSlot}
                  backTo={backTo}
                />
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-[14px] text-gray-600">Không tìm thấy món nào khớp “{q}”.</p>
          )}

          <QuickAddForm date={dateStr} slot={addSlot} backTo={backTo} />
        </Sheet>
      )}
    </>
  );
}

function Macro({ label, value, target }: { label: string; value: number; target: number | null }) {
  return (
    <div>
      <dt className="text-[12px] text-gray-600">{label}</dt>
      <dd className="text-[15px] font-semibold tabular-nums text-gray-900">
        {value.toLocaleString("vi-VN")}
        <span className="text-[12px] font-normal text-gray-500">
          {target != null ? ` / ${target} g` : " g"}
        </span>
      </dd>
    </div>
  );
}
