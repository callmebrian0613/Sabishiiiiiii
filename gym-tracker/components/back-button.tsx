"use client";

import { useRouter } from "next/navigation";

/** Quay lại trang trước (giữ nguyên filter của Library); nếu mở link trực tiếp thì về fallback. */
export function BackButton({ fallback, label }: { fallback: string; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-primary"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}
