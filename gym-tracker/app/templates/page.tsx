import { Goal, Level } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TemplateCard } from "@/components/plan/template-card";
import { GOAL_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { templateSummaryInclude, toPlanSummary } from "@/lib/templates";
import { CURRENT_USER_ID } from "@/lib/user";

export const metadata: Metadata = { title: "Plan mẫu · Gym Tracker" };

type SP = Record<string, string | string[] | undefined>;
type SearchParams = Promise<SP>;

const DAYS = ["3", "4", "5", "6"];

// AC-0b: list tất cả templates, filter theo level / goal / days, "Dùng plan này" → clone + tắt plan cũ
export default function TemplatesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <div>
        <h1 className="text-base font-semibold text-gray-900">Plan mẫu</h1>
        <p className="text-[13px] text-gray-600">Chọn 1 plan để bắt đầu. Plan đang dùng sẽ được thay thế.</p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-hidden />}>
        <TemplateList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

async function TemplateList({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const level = Object.values(Level).find((l) => l === one(sp.level));
  const goal = Object.values(Goal).find((g) => g === one(sp.goal));
  const days = DAYS.find((d) => d === one(sp.days));

  const [templates, active] = await Promise.all([
    prisma.workoutPlanTemplate.findMany({
      where: { level, goal, daysPerWeek: days ? Number(days) : undefined },
      orderBy: [{ popularity: "desc" }, { daysPerWeek: "asc" }],
      include: templateSummaryInclude,
    }),
    prisma.workoutPlan.findFirst({
      where: { userId: CURRENT_USER_ID, active: true },
      select: { fromTemplateId: true },
    }),
  ]);

  // Link filter: giữ các filter khác, đổi/bỏ 1 key
  const href = (key: string, value?: string) => {
    const next = new URLSearchParams();
    for (const k of ["level", "goal", "days"]) {
      const v = k === key ? value : one(sp[k]);
      if (v) next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/templates?${qs}` : "/templates";
  };

  const current = { level, goal, days };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <FilterRow label="Level" param="level" current={current.level} options={LEVEL_LABEL} href={href} />
        <FilterRow label="Mục tiêu" param="goal" current={current.goal} options={GOAL_LABEL} href={href} />
        <FilterRow
          label="Số buổi/tuần"
          param="days"
          current={current.days}
          options={Object.fromEntries(DAYS.map((d) => [d, `${d} buổi`]))}
          href={href}
        />
      </div>

      <p className="text-[13px] text-gray-600">{templates.length} plan</p>

      {templates.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-gray-100 bg-white p-6 text-center">
          <p className="text-sm text-gray-800">Không có plan mẫu nào khớp bộ lọc.</p>
          <Link href="/templates" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
            Xóa bộ lọc
          </Link>
        </div>
      ) : (
        templates.map((t) => (
          <TemplateCard key={t.slug} plan={toPlanSummary(t)} isCurrent={active?.fromTemplateId === t.slug} />
        ))
      )}

      <div className="flex flex-col items-center pb-2">
        <Link href="/onboarding" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Chưa biết chọn gì? Trả lời 4 câu để được gợi ý
        </Link>
        <Link href="/plan/new" className="inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Tự tạo plan
        </Link>
      </div>
    </div>
  );
}

function FilterRow({
  label,
  param,
  current,
  options,
  href,
}: {
  label: string;
  param: string;
  current?: string;
  options: Record<string, string>;
  href: (key: string, value?: string) => string;
}) {
  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center whitespace-nowrap rounded-full border px-4 text-sm font-medium ${
      active ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700"
    }`;

  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-gray-700">{label}</p>
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <div className="flex w-max gap-2">
          <Link href={href(param)} replace scroll={false} aria-current={!current || undefined} className={chip(!current)}>
            Tất cả
          </Link>
          {Object.entries(options).map(([v, l]) => (
            <Link
              key={v}
              href={href(param, v)}
              replace
              scroll={false}
              aria-current={current === v || undefined}
              className={chip(current === v)}
            >
              {l}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
