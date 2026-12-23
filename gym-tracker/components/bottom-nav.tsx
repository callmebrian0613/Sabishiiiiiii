"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const TABS = [
  {
    href: "/",
    label: "Hôm nay",
    match: (p: string) => p === "/" || ["/plan", "/templates", "/onboarding", "/session"].some((s) => p.startsWith(s)),
    icon: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/library",
    label: "Thư viện",
    match: (p: string) => p.startsWith("/library") || p.startsWith("/exercise"),
    icon: <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />,
  },
  {
    href: "/history",
    label: "Lịch sử",
    match: (p: string) => p.startsWith("/history") || p.startsWith("/progress"),
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    href: "/me",
    label: "Tôi",
    match: (p: string) => p.startsWith("/me"),
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </>
    ),
  },
];

export function BottomNav() {
  // usePathname() là dữ liệu URL → phải nằm trong <Suspense> (Cache Components).
  // Fallback: nav tĩnh chưa đánh dấu tab, thay ngay khi có pathname.
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <ActiveNav />
    </Suspense>
  );
}

/** Trang đăng nhập không có bottom nav. */
const HIDDEN_PREFIXES = ["/login", "/auth"];

function ActiveNav() {
  const pathname = usePathname();
  if (HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return <NavList pathname={pathname} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-[480px] grid-cols-4">
        {TABS.map((t) => {
          const active = pathname != null && t.match(pathname);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? "text-primary" : "text-gray-600"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active ? 2.2 : 1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  {t.icon}
                </svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
