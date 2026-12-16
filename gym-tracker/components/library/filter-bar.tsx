"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { EQUIPMENT_LABEL, KIND_LABEL, LEVEL_LABEL, MECHANIC_LABEL, MUSCLE_LABEL } from "@/lib/labels";

type Key = "q" | "muscle" | "level" | "equipment" | "mechanic" | "kind";

const SELECTS: { key: Exclude<Key, "q" | "muscle">; label: string; options: Record<string, string> }[] = [
  { key: "kind", label: "Loại bài", options: KIND_LABEL },
  { key: "level", label: "Level", options: LEVEL_LABEL },
  { key: "equipment", label: "Dụng cụ", options: EQUIPMENT_LABEL },
  { key: "mechanic", label: "Kiểu bài", options: MECHANIC_LABEL },
];

export function FilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");

  function update(changes: Partial<Record<Key, string | null>>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page"); // đổi filter thì quay về trang 1
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // Tìm kiếm: debounce 300ms để không query mỗi lần gõ phím
  useEffect(() => {
    if (q.trim() === (params.get("q") ?? "")) return;
    const t = setTimeout(() => update({ q: q.trim() || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const muscle = params.get("muscle");
  const activeCount = SELECTS.filter((s) => params.get(s.key)).length;

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="lib-search" className="mb-1.5 block text-[13px] font-medium text-gray-700">
          Tìm theo tên
        </label>
        <input
          id="lib-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          enterKeyHint="search"
          autoComplete="off"
          className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-3 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
        />
      </div>

      {/* Nhóm cơ — chip cuộn ngang */}
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <div className="flex w-max gap-2" role="group" aria-label="Nhóm cơ">
          <MuscleChip active={!muscle} onClick={() => update({ muscle: null })}>
            Tất cả
          </MuscleChip>
          {Object.entries(MUSCLE_LABEL).map(([value, label]) => (
            <MuscleChip key={value} active={muscle === value} onClick={() => update({ muscle: value })}>
              {label}
            </MuscleChip>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="min-h-11 rounded-md border border-primary px-4 text-sm font-medium text-primary"
        >
          Bộ lọc{activeCount > 0 && ` (${activeCount})`}
        </button>
        {isPending && <span className="text-xs text-gray-500">Đang tải…</span>}
      </div>

      {open && (
        <div className="space-y-3 rounded-lg border border-gray-100 bg-white p-4">
          <div className="grid grid-cols-2 gap-3">
            {SELECTS.map((s) => (
              <div key={s.key}>
                <label htmlFor={`f-${s.key}`} className="mb-1.5 block text-[13px] font-medium text-gray-700">
                  {s.label}
                </label>
                <select
                  id={`f-${s.key}`}
                  value={params.get(s.key) ?? ""}
                  onChange={(e) => update({ [s.key]: e.target.value || null })}
                  className="min-h-11 w-full rounded-md border border-gray-200 bg-white px-2 text-base text-gray-800 focus:border-primary-400 focus:outline-none"
                >
                  <option value="">Tất cả</option>
                  {Object.entries(s.options).map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => update({ kind: null, level: null, equipment: null, mechanic: null })}
              className="min-h-11 text-sm font-medium text-primary"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function MuscleChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-11 whitespace-nowrap rounded-full border px-4 text-sm font-medium ${
        active ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-gray-700"
      }`}
    >
      {children}
    </button>
  );
}
