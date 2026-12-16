import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExerciseCard } from "@/components/library/exercise-card";
import { FilterBar } from "@/components/library/filter-bar";
import { connection } from "next/server";
import { getLibraryFacets, getLibraryPage, parseLibraryFilters } from "@/lib/exercises";

export const metadata: Metadata = { title: "Thư viện bài tập · Gym Tracker" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// AC-3: /library — grid cards + filter nhóm cơ / level / equipment / mechanic / kind
export default function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-[480px] space-y-4 px-4 pt-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold text-gray-900">Thư viện bài tập</h1>
        <Link
          href="/library/body"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-primary px-3 text-sm font-medium text-primary"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
            <circle cx="12" cy="4.5" r="2" />
            <path d="M12 7v7m0 0-3 7m3-7 3 7M6 10l6-2 6 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Chọn theo cơ
        </Link>
      </div>

      <Suspense fallback={<div className="h-[72px]" />}>
        <FilterBarWithFacets />
      </Suspense>

      <Suspense fallback={<GridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function FilterBarWithFacets() {
  await connection();
  return <FilterBar facets={await getLibraryFacets()} />;
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const filters = parseLibraryFilters(sp);
  const { total, items, page, pageCount } = await getLibraryPage(filters);

  if (total === 0) {
    return (
      <div className="rounded-lg border border-gray-100 bg-white p-6 text-center">
        <p className="text-sm text-gray-800">Không có bài tập nào khớp bộ lọc.</p>
        <Link href="/library" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary">
          Xóa tất cả bộ lọc
        </Link>
      </div>
    );
  }

  const hrefFor = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "page") next.set(k, v);
    if (p > 1) next.set("page", String(p));
    const qs = next.toString();
    return qs ? `/library?${qs}` : "/library";
  };

  return (
    <section aria-label="Kết quả" className="space-y-3">
      <p className="text-[13px] text-gray-600">{total} bài tập</p>

      {/* auto-rows-fr: mọi hàng cao bằng nhau; min-w-0: ô không bị nội dung dài đẩy rộng */}
      <ul className="grid grid-cols-2 auto-rows-fr gap-3">
        {items.map((ex, i) => (
          <li key={ex.slug} className="min-w-0">
            <ExerciseCard ex={ex} eager={i < 2} />
          </li>
        ))}
      </ul>

      {pageCount > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-between py-2">
          <PageLink href={page > 1 ? hrefFor(page - 1) : undefined}>← Trước</PageLink>
          <span className="text-[13px] text-gray-600">
            Trang {page} / {pageCount}
          </span>
          <PageLink href={page < pageCount ? hrefFor(page + 1) : undefined}>Sau →</PageLink>
        </nav>
      )}
    </section>
  );
}

function PageLink({ href, children }: { href?: string; children: React.ReactNode }) {
  const cls = "inline-flex min-h-11 items-center rounded-md border px-4 text-sm font-medium";
  return href ? (
    <Link href={href} className={`${cls} border-primary text-primary`}>
      {children}
    </Link>
  ) : (
    <span aria-disabled className={`${cls} border-gray-100 text-gray-400`}>
      {children}
    </span>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-[230px] animate-pulse rounded-lg bg-gray-100" />
      ))}
    </div>
  );
}
