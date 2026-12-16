"use client";

import type { EquipmentAccess, Goal, Level } from "@prisma/client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { choosePlan, suggestPlans, type SuggestedPlan } from "@/app/onboarding/actions";
import { Chip } from "@/components/chip";
import { LEVEL_LABEL } from "@/lib/labels";
import type { OnboardingAnswers } from "@/lib/plan-match";

type Draft = Partial<OnboardingAnswers>;

const LEVELS: { value: Level; title: string; hint: string }[] = [
  { value: "BEGINNER", title: "Người mới", hint: "Chưa tập hoặc tập dưới 6 tháng" },
  { value: "INTERMEDIATE", title: "Trung bình", hint: "Tập đều 6 tháng – 2 năm, quen kỹ thuật các bài chính" },
  { value: "ADVANCED", title: "Nâng cao", hint: "Tập đều trên 2 năm" },
];

const GOALS: { value: Goal; title: string; hint: string }[] = [
  { value: "BUILD_MUSCLE", title: "Tăng cơ", hint: "Cơ to và săn chắc hơn" },
  { value: "LOSE_FAT", title: "Giảm mỡ", hint: "Đốt mỡ, giữ cơ" },
  { value: "STRENGTH", title: "Tăng sức mạnh", hint: "Nâng được nặng hơn" },
  { value: "ENDURANCE", title: "Tăng sức bền", hint: "Chạy, đạp, bơi được lâu hơn" },
  { value: "GENERAL_FITNESS", title: "Khỏe tổng quát", hint: "Khỏe hơn, dẻo dai hơn mỗi ngày" },
];

const EQUIPMENT: { value: EquipmentAccess; title: string; hint: string }[] = [
  { value: "FULL_GYM", title: "Phòng gym", hint: "Đầy đủ máy, tạ đòn, tạ đơn" },
  { value: "HOME_WITH_WEIGHTS", title: "Ở nhà, có tạ", hint: "Tạ đơn, ghế tập" },
  { value: "BODYWEIGHT_ONLY", title: "Tay không", hint: "Không cần dụng cụ" },
];

const DAYS = [3, 4, 5, 6];
const MINUTES = [30, 45, 60, 90];
const WEEKDAY = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const STEPS = ["Level", "Mục tiêu", "Dụng cụ", "Lịch tập"] as const;

export function OnboardingWizard({ initial, hasActivePlan }: { initial: Draft; hasActivePlan: boolean }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(initial);
  const [results, setResults] = useState<SuggestedPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [choosing, setChoosing] = useState<string | null>(null);

  const set = (patch: Draft) => setDraft((d) => ({ ...d, ...patch }));
  const canNext = [
    !!draft.level,
    !!draft.goal,
    !!draft.equipmentAccess,
    !!draft.daysPerWeek && !!draft.sessionMinutes,
  ][step];

  function next() {
    if (step < STEPS.length - 1) return setStep(step + 1);
    setError(null);
    startTransition(async () => {
      try {
        setResults(await suggestPlans(draft as OnboardingAnswers));
      } catch {
        setError("Không lấy được gợi ý. Thử lại nhé.");
      }
    });
  }

  function pick(slug: string) {
    setChoosing(slug);
    startTransition(() => choosePlan(slug)); // action tự redirect về Home
  }

  if (results) {
    return (
      <Results
        results={results}
        hasActivePlan={hasActivePlan}
        pending={pending}
        choosing={choosing}
        onPick={pick}
        onBack={() => setResults(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Tiến độ */}
      <div>
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-gray-200"}`} />
          ))}
        </div>
        <p className="mt-2 text-[13px] text-gray-600">
          Bước {step + 1}/{STEPS.length} · {STEPS[step]}
        </p>
      </div>

      {step === 0 && (
        <Question title="Bạn đã tập gym bao lâu?">
          {LEVELS.map((o) => (
            <Option key={o.value} {...o} selected={draft.level === o.value} onSelect={() => set({ level: o.value })} />
          ))}
        </Question>
      )}

      {step === 1 && (
        <Question title="Mục tiêu chính của bạn?">
          {GOALS.map((o) => (
            <Option key={o.value} {...o} selected={draft.goal === o.value} onSelect={() => set({ goal: o.value })} />
          ))}
        </Question>
      )}

      {step === 2 && (
        <Question title="Bạn tập ở đâu?">
          {EQUIPMENT.map((o) => (
            <Option
              key={o.value}
              {...o}
              selected={draft.equipmentAccess === o.value}
              onSelect={() => set({ equipmentAccess: o.value })}
            />
          ))}
        </Question>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-gray-900">Bạn rảnh tập bao nhiêu?</h2>
          <Segmented
            label="Số buổi mỗi tuần"
            options={DAYS}
            unit="buổi"
            value={draft.daysPerWeek}
            onChange={(v) => set({ daysPerWeek: v })}
          />
          <Segmented
            label="Thời gian mỗi buổi"
            options={MINUTES}
            unit="phút"
            value={draft.sessionMinutes}
            onChange={(v) => set({ sessionMinutes: v })}
          />
        </div>
      )}

      {error && <p className="rounded-md bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}

      <div className="flex gap-2 pt-2">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="min-h-12 flex-1 rounded-md border border-primary text-sm font-medium text-primary"
          >
            Quay lại
          </button>
        )}
        <button
          type="button"
          onClick={next}
          disabled={!canNext || pending}
          className="min-h-12 flex-[2] rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600 disabled:bg-primary-200"
        >
          {step < STEPS.length - 1 ? "Tiếp" : pending ? "Đang tìm plan…" : "Xem plan gợi ý"}
        </button>
      </div>
    </div>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-base font-semibold text-gray-900">{title}</legend>
      {children}
    </fieldset>
  );
}

function Option({
  title,
  hint,
  selected,
  onSelect,
}: {
  title: string;
  hint: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex min-h-16 w-full items-center gap-3 rounded-lg border p-4 text-left ${
        selected ? "border-primary bg-primary-0" : "border-gray-100 bg-white"
      }`}
    >
      <span
        aria-hidden
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-primary" : "border-gray-300"
        }`}
      >
        {selected && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
      <span>
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="block text-[13px] text-gray-600">{hint}</span>
      </span>
    </button>
  );
}

function Segmented({
  label,
  options,
  unit,
  value,
  onChange,
}: {
  label: string;
  options: number[];
  unit: string;
  value?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-1.5 text-[13px] font-medium text-gray-700">{label}</p>
      <div className="grid grid-cols-4 gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={`flex min-h-14 flex-col items-center justify-center rounded-lg border ${
              value === o ? "border-primary bg-primary-0 text-primary" : "border-gray-100 bg-white text-gray-800"
            }`}
          >
            <span className="text-base font-semibold">{o}</span>
            <span className="text-[11px]">{unit}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Results({
  results,
  hasActivePlan,
  pending,
  choosing,
  onPick,
  onBack,
}: {
  results: SuggestedPlan[];
  hasActivePlan: boolean;
  pending: boolean;
  choosing: string | null;
  onPick: (slug: string) => void;
  onBack: () => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold text-gray-900">
          {results.length ? `${results.length} plan hợp với bạn` : "Chưa có plan phù hợp"}
        </h2>
        {hasActivePlan && results.length > 0 && (
          <p className="mt-1 text-[13px] text-gray-600">Chọn plan mới sẽ thay cho plan bạn đang dùng.</p>
        )}
      </div>

      {results.length === 0 && (
        <div className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
          <p className="text-sm text-gray-800">
            Hiện chưa có template nào khớp với lựa chọn của bạn. Bạn có thể tự tạo plan từ thư viện bài tập.
          </p>
          <Link
            href="/plan/new"
            className="flex min-h-12 items-center justify-center rounded-md bg-primary text-sm font-medium text-white"
          >
            Tự tạo plan
          </Link>
        </div>
      )}

      {results.map((p, i) => (
        <article key={p.slug} className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
          <header className="space-y-1.5">
            {i === 0 && <Chip tone="success">Hợp nhất</Chip>}
            <h3 className="text-sm font-semibold text-gray-900">{p.name}</h3>
            <p className="text-[13px] leading-relaxed text-gray-700">{p.description}</p>
          </header>

          <div className="flex flex-wrap gap-1.5">
            <Chip tone="primary">{p.daysPerWeek} buổi/tuần</Chip>
            <Chip>{p.sessionMinutes} phút/buổi</Chip>
            <Chip>{LEVEL_LABEL[p.level]}</Chip>
          </div>

          {/* Lịch tuần */}
          <ol className="grid grid-cols-7 gap-1" aria-label="Lịch tuần">
            {p.days.map((d) => (
              <li
                key={d.dayOfWeek}
                className={`flex flex-col items-center rounded-md px-0.5 py-1.5 ${
                  d.restDay ? "bg-gray-50 text-gray-400" : "bg-primary-50 text-primary"
                }`}
              >
                <span className="text-[11px] font-semibold">{WEEKDAY[d.dayOfWeek - 1]}</span>
                <span className="text-[10px]">{d.restDay ? "Nghỉ" : `${d.exerciseCount} bài`}</span>
              </li>
            ))}
          </ol>

          {p.reasons.length > 0 && (
            <ul className="flex flex-wrap gap-1.5" aria-label="Lý do gợi ý">
              {p.reasons.map((r) => (
                <li key={r}>
                  <Chip tone="success">✓ {r}</Chip>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => onPick(p.slug)}
            disabled={pending}
            className="min-h-12 w-full rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600 disabled:bg-primary-200"
          >
            {choosing === p.slug ? "Đang tạo plan…" : "Dùng plan này"}
          </button>
        </article>
      ))}

      <button
        type="button"
        onClick={onBack}
        disabled={pending}
        className="min-h-12 w-full rounded-md border border-primary text-sm font-medium text-primary"
      >
        Sửa câu trả lời
      </button>
    </div>
  );
}
