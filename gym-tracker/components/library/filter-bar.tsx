"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { LibraryFacets } from "@/lib/exercises";
import { EQUIPMENT_LABEL, KIND_LABEL, LEVEL_LABEL, MECHANIC_LABEL, MUSCLE_LABEL } from "@/lib/labels";

type FilterKey = "muscle" | "kind" | "level" | "equipment" | "mechanic";
type Draft = Partial<Record<FilterKey, string>>;

// Thứ tự hiển thị cố định (không theo thứ tự groupBy của DB); chỉ hiện giá trị có trong facets
const SECTIONS: { key: FilterKey; label: string; labels: Record<string, string>; cols: string }[] = [
  { key: "muscle", label: "Nhóm cơ", labels: MUSCLE_LABEL, cols: "grid-cols-3" },
  { key: "kind", label: "Loại bài", labels: KIND_LABEL, cols: "grid-cols-3" },
  { key: "level", label: "Level", labels: LEVEL_LABEL, cols: "grid-cols-3" },
  { key: "equipment", label: "Dụng cụ", labels: EQUIPMENT_LABEL, cols: "grid-cols-2" },
  { key: "mechanic", label: "Kiểu bài", labels: MECHANIC_LABEL, cols: "grid-cols-2" },
];
const KEYS = SECTIONS.map((s) => s.key);

export function FilterBar({ facets }: { facets: LibraryFacets }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sheet, setSheet] = useState(false);

  const current: Draft = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? undefined]));
  const activeCount = KEYS.filter((k) => current[k]).length;

  function apply(next: Draft, nextQ = q) {
    const sp = new URLSearchParams();
    if (nextQ.trim()) sp.set("q", nextQ.trim());
    for (const k of KEYS) if (next[k]) sp.set(k, next[k]!);
    const qs = sp.toString(); // đổi filter → về trang 1 (không giữ page)
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // Tìm kiếm: debounce 300ms để không query mỗi lần gõ phím
  useEffect(() => {
    if (q.trim() === (params.get("q") ?? "")) return;
    const t = setTimeout(() => apply(current, q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="lib-search" className="mb-1.5 block text-[13px] font-medium text-gray-700">
          Tìm theo tên
        </label>
        <div className="flex gap-2">
          <input
            id="lib-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            enterKeyHint="search"
            autoComplete="off"
            className="min-h-11 min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-haspopup="dialog"
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm font-medium ${
              activeCount ? "border-primary bg-primary text-white" : "border-primary bg-white text-primary"
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
            </svg>
            Lọc{activeCount > 0 && ` (${activeCount})`}
          </button>
        </div>
      </div>

      {/* Bộ lọc đang áp dụng — chạm × để bỏ từng cái */}
      {activeCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {SECTIONS.filter((s) => current[s.key]).map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => apply({ ...current, [s.key]: undefined })}
              aria-label={`Bỏ lọc ${s.label}: ${s.labels[current[s.key]!]}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-primary-50 py-1 pl-3 pr-2 text-[13px] font-medium text-primary"
            >
              {s.labels[current[s.key]!]}
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path d="M7 7l10 10M17 7L7 17" strokeLinecap="round" />
              </svg>
            </button>
          ))}
          <button
            type="button"
            onClick={() => apply({})}
            className="inline-flex min-h-9 items-center px-1 text-[13px] font-medium text-gray-600 underline-offset-2 hover:underline"
          >
            Xóa tất cả
          </button>
          {isPending && <span className="text-xs text-gray-500">Đang tải…</span>}
        </div>
      )}

      {sheet && (
        <FilterSheet
          initial={current}
          q={q}
          facets={facets}
          onClose={() => setSheet(false)}
          onApply={(d) => {
            setSheet(false);
            apply(d);
          }}
        />
      )}
    </div>
  );
}

function FilterSheet({
  initial,
  q,
  facets,
  onClose,
  onApply,
}: {
  initial: Draft;
  q: string;
  facets: LibraryFacets;
  onClose: () => void;
  onApply: (d: Draft) => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [count, setCount] = useState<number | null>(null);

  // Khóa cuộn trang phía sau; Esc để đóng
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

  // Đếm trước số bài khớp bộ lọc đang chọn → nút "Xem N bài"
  useEffect(() => {
    const ctrl = new AbortController();
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    for (const k of KEYS) if (draft[k]) sp.set(k, draft[k]!);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/exercises?${sp}`, { signal: ctrl.signal });
        setCount(((await res.json()) as { total: number }).total);
      } catch {
        /* hủy do đổi lựa chọn — bỏ qua */
      }
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [draft, q]);

  const toggle = (k: FilterKey, v: string) => setDraft((d) => ({ ...d, [k]: d[k] === v ? undefined : v }));
  const hasAny = KEYS.some((k) => draft[k]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Bộ lọc" className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-page)]">
      <header className="flex items-center justify-between border-b border-gray-100 bg-white px-4 pb-2 pt-[max(8px,env(safe-area-inset-top))]">
        <h2 className="text-base font-semibold text-gray-900">Bộ lọc</h2>
        <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-2 flex size-11 items-center justify-center text-gray-600">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
        {SECTIONS.map((s) => {
          const options = Object.keys(s.labels).filter((v) => (facets[s.key] as string[]).includes(v));
          return (
            <fieldset key={s.key}>
              <div className="mb-2 flex items-center justify-between">
                <legend className="text-sm font-semibold text-gray-900">{s.label}</legend>
                {s.key === "muscle" && (
                  <Link href="/library/body" className="inline-flex min-h-9 items-center text-[13px] font-medium text-primary">
                    Chọn trên hình cơ thể →
                  </Link>
                )}
              </div>
              <div className={`grid ${s.cols} gap-2`}>
                {options.map((v) => {
                  const on = draft[s.key] === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.key, v)}
                      className={`min-h-11 rounded-md border px-2 text-sm font-medium leading-tight ${
                        on ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700"
                      }`}
                    >
                      {s.labels[v]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>

      <footer className="flex gap-2 border-t border-gray-100 bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setDraft({})}
          disabled={!hasAny}
          className="min-h-12 flex-1 rounded-md border border-gray-200 text-sm font-medium text-gray-700 disabled:text-gray-300"
        >
          Bỏ chọn
        </button>
        <button
          type="button"
          onClick={() => onApply(draft)}
          disabled={count === 0}
          className="min-h-12 flex-[2] rounded-md bg-primary text-sm font-semibold text-white active:bg-primary-600 disabled:bg-primary-200"
        >
          {count == null ? "Xem kết quả" : count === 0 ? "Không có bài nào" : `Xem ${count} bài`}
        </button>
      </footer>
    </div>
  );
}
