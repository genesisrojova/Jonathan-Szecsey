"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Overview" },
  { href: "/dashboard/months", label: "Month by month" },
  { href: "/dashboard/to-do", label: "To-do & email" },
];

/** Splits the dashboard into short pages that each fit on one screen. */
export function DashboardTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard pages" className="no-print -mx-1 flex gap-1 overflow-x-auto rounded-xl bg-soil-100/70 p-1">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex-1 rounded-lg px-3 py-1.5 text-center text-[13px] font-semibold whitespace-nowrap transition-colors ${
              on ? "bg-white text-leaf-800 shadow-sm" : "text-stone-600 hover:bg-white/60 hover:text-leaf-800"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Small header shared by the three dashboard pages. */
export function DashboardHeader({ year, actions }: { year: number; actions?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">{year}</div>
          <h1 className="text-2xl leading-tight font-semibold sm:text-[28px]">Dashboard</h1>
        </div>
        {actions}
      </div>
      <DashboardTabs />
    </div>
  );
}
