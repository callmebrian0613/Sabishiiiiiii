"use client";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { addExercise } from "@/app/actions/plan";
import type { ExerciseSearchItem } from "@/lib/exercises";
import { EQUIPMENT_LABEL, MUSCLE_LABEL, displayName } from "@/lib/labels";

type Result = { total: number; page: number; pageCount: number; items: ExerciseSearchItem[] };

// "CARDIO" ở đây lọc theo kind (khớp /library?kind=CARDIO), còn lại lọc theo nhóm cơ chính
const FILTERS = [
  ...Object.entries(MUSCLE_LABEL).filter(([k]) => k !== "CARDIO" && k !== "FULL_BODY"),
  ["CARDIO", "Cardio"],
] as [string, string][];

export function AddExerciseButton({ planDayId, dayName }: { planDayId: string; dayName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-white active:bg-primary-600"
      >
        <span aria-hidden className="text-lg leading-none">+</span> Thêm bài
      </button>
      {open && <ExercisePicker planDayId={planDayId} dayName={dayName} onClose={() => setOpen(false)} />}
    </>
  );
}

function ExercisePicker({ planDayId, dayName, onClose }: { planDayId: string; dayName: string; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState<Record<string, number>>({}); // slug → số lần đã thêm
  const [, startTransition] = useTransition();

  // Khóa cuộn trang phía sau khi sheet mở; Esc để đóng
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Tải kết quả — debounce khi gõ, hủy request cũ khi đổi điều kiện
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (filter === "CARDIO") sp.set("kind", "CARDIO");
      else if (filter) sp.set("muscle", filter);
      if (page > 1) sp.set("page", String(page));
      setLoading(true);
      try {
        const res = await fetch(`/api/exercises?${sp}`, { signal: ctrl.signal });
        const json = (await res.json()) as Result;
        setData((prev) => (page > 1 && prev ? { ...json, items: [...prev.items, ...json.items] } : json));
      } catch (e) {
        if ((e as Error).name !== "AbortError") setData((prev) => prev ?? { total: 0, page: 1, pageCount: 1, items: [] });
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, page > 1 ? 0 : 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, filter, page]);

  function add(slug: string) {
    setAdded((a) => ({ ...a, [slug]: (a[slug] ?? 0) + 1 }));
    startTransition(() => addExercise(planDayId, slug));
  }

  const totalAdded = Object.values(added).reduce((n, c) => n + c, 0);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Thêm bài vào ${dayName}`} className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-page)]">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-4 pb-2 pt-[max(8px,env(safe-area-inset-top))]">
        <h2 className="text-sm font-semibold text-gray-900">Thêm bài vào {dayName}</h2>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 min-h-11 px-2 text-sm font-semibold text-primary"
        >
          {totalAdded > 0 ? `Xong (${totalAdded})` : "Đóng"}
        </button>
      </header>

      {/* Tìm + nhóm cơ trên 1 hàng — không còn hàng chip phải kéo ngang */}
      <div className="grid grid-cols-[1fr_9rem] gap-2 border-b border-gray-100 bg-white px-4 py-3">
        <div className="min-w-0">
          <label htmlFor="picker-search" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Tìm theo tên
          </label>
          <input
            id="picker-search"
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            enterKeyHint="search"
            autoComplete="off"
            className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="picker-muscle" className="mb-1.5 block text-[13px] font-medium text-gray-700">
            Nhóm cơ
          </label>
          <select
            id="picker-muscle"
            value={filter ?? ""}
            onChange={(e) => {
              setFilter(e.target.value || null);
              setPage(1);
            }}
            className={`min-h-11 w-full rounded-md border px-2 text-base focus:border-primary-400 focus:outline-none ${
              filter ? "border-primary bg-primary-0 text-primary" : "border-gray-200 bg-white text-gray-800"
            }`}
          >
            <option value="">Tất cả</option>
            {FILTERS.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        {data && <p className="px-4 pt-3 text-[13px] text-gray-600">{data.total} bài</p>}
        <ul className="divide-y divide-gray-100">
          {data?.items.map((ex) => {
            const count = added[ex.slug] ?? 0;
            return (
              <li key={ex.slug} className="flex items-center gap-3 bg-white px-4 py-2">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-gray-50">
                  {ex.image && <Image src={ex.image} alt="" fill sizes="48px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900">{displayName(ex)}</p>
                  <p className="truncate text-xs text-gray-600">
                    {MUSCLE_LABEL[ex.primaryMuscle]} · {EQUIPMENT_LABEL[ex.equipment]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => add(ex.slug)}
                  aria-label={`Thêm ${displayName(ex)}`}
                  className={`min-h-11 shrink-0 rounded-md px-3 text-sm font-medium ${
                    count ? "bg-success-bg text-success" : "border border-primary text-primary"
                  }`}
                >
                  {count ? `✓ Đã thêm${count > 1 ? ` ×${count}` : ""}` : "Thêm"}
                </button>
              </li>
            );
          })}
        </ul>

        {loading && <p className="px-4 py-4 text-center text-sm text-gray-500">Đang tải…</p>}
        {!loading && data?.items.length === 0 && (
          <p className="px-4 py-6 text-center text-sm text-gray-600">Không tìm thấy bài nào.</p>
        )}
        {!loading && data && data.page < data.pageCount && (
          <div className="p-4">
            <button
              type="button"
              onClick={() => setPage(data.page + 1)}
              className="min-h-11 w-full rounded-md border border-primary text-sm font-medium text-primary"
            >
              Xem thêm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
