"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Model, { type IMuscleStats } from "react-body-highlighter";
import { BODY_GROUPS, GROUP_TO_PARTS, GROUP_VIEW, groupForPart } from "@/lib/body-map";
import type { BodyPickerData } from "@/lib/body-picker-data";
import { LEVEL_LABEL, MUSCLE_LABEL, displayName } from "@/lib/labels";

type View = "anterior" | "posterior";
type Selected = (typeof BODY_GROUPS)[number] | "CARDIO" | null;

export function BodyPicker({ data }: { data: BodyPickerData }) {
  const [view, setView] = useState<View>("anterior");
  const [selected, setSelected] = useState<Selected>(null);

  function select(g: Selected) {
    setSelected((cur) => (cur === g ? null : g)); // chạm lại lần nữa để bỏ chọn
    if (g && g !== "CARDIO") setView(GROUP_VIEW[g]);
  }

  function onMuscleClick({ muscle }: IMuscleStats) {
    const g = groupForPart(muscle);
    if (g) select(g);
  }

  const highlighted = selected && selected !== "CARDIO" ? [{ name: selected, muscles: GROUP_TO_PARTS[selected] }] : [];

  return (
    <div className="space-y-4">
      {/* Trước / Sau */}
      <div role="tablist" aria-label="Mặt cơ thể" className="grid grid-cols-2 rounded-lg bg-gray-100 p-1">
        {(
          [
            ["anterior", "Mặt trước"],
            ["posterior", "Mặt sau"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`min-h-11 rounded-md text-sm font-medium ${
              view === v ? "bg-white text-primary shadow-sm" : "text-gray-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-gray-100 bg-white p-4">
        <div className="mx-auto w-full max-w-[240px] [&_polygon]:cursor-pointer [&_polygon]:transition-[fill]">
          <Model
            type={view}
            data={highlighted}
            onClick={onMuscleClick}
            bodyColor="var(--gray-300)"
            highlightedColors={["var(--primary-500)"]}
            svgStyle={{ width: "100%", height: "auto" }}
          />
        </div>
        <p className="mt-2 text-center text-[13px] text-gray-600">Chạm vào nhóm cơ để xem bài tập</p>
      </div>

      <button
        type="button"
        onClick={() => select("CARDIO")}
        aria-pressed={selected === "CARDIO"}
        className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-md border text-sm font-medium ${
          selected === "CARDIO" ? "border-primary bg-primary text-white" : "border-primary bg-white text-primary"
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
          <path d="M3 12h4l2-5 4 10 2-5h6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Cardio · {data.CARDIO.total} bài
      </button>

      {/* Chọn nhanh — thay thế cho SVG (bàn phím / screen reader) */}
      <div>
        <p className="mb-2 text-[13px] font-medium text-gray-700">Hoặc chọn nhanh</p>
        <div className="flex flex-wrap gap-2">
          {BODY_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => select(g)}
              aria-pressed={selected === g}
              className={`min-h-11 rounded-full border px-4 text-sm font-medium ${
                selected === g ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              {MUSCLE_LABEL[g]}
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <>
          {/* chừa chỗ để vẫn cuộn tới chip phía dưới khi sheet đang mở */}
          <div className="h-[60vh]" aria-hidden />
          <ExerciseSheet group={selected} data={data} onClose={() => setSelected(null)} />
        </>
      )}
    </div>
  );
}

function ExerciseSheet({
  group,
  data,
  onClose,
}: {
  group: Exclude<Selected, null>;
  data: BodyPickerData;
  onClose: () => void;
}) {
  const { total, top } = data[group];
  const seeAll = group === "CARDIO" ? "/library?kind=CARDIO" : `/library?muscle=${group}`;
  const title = MUSCLE_LABEL[group];

  return (
    <section
      aria-label={`Bài tập ${title}`}
      className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 mx-auto max-h-[60vh] max-w-[480px] overflow-y-auto rounded-t-xl border border-b-0 border-gray-100 bg-white shadow-[0_-8px_24px_rgb(0_0_0/0.08)]"
    >
      <header className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-4 py-2">
        <h2 className="text-sm font-semibold text-gray-900">
          {title} <span className="font-normal text-gray-600">· {total} bài</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="-mr-2 flex size-11 items-center justify-center text-gray-600"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <ul className="divide-y divide-gray-100">
        {top.map((ex) => (
          <li key={ex.slug}>
            <Link href={`/exercise/${ex.slug}`} className="flex min-h-16 items-center gap-3 px-4 py-2 active:bg-gray-50">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
                {ex.image && <Image src={ex.image} alt="" fill sizes="48px" className="object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900">{displayName(ex)}</p>
                <p className="text-xs text-gray-500">{LEVEL_LABEL[ex.level]}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {total > top.length && (
        <div className="border-t border-gray-100 p-3">
          <Link
            href={seeAll}
            className="flex min-h-11 items-center justify-center rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
          >
            Xem tất cả {total} bài
          </Link>
        </div>
      )}
    </section>
  );
}
