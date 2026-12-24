"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Overview" },
  { href: "/dashboard/months", label: "Month by month" },
  { href: "/dashboard/to-do", label: "To-do & email" },
];

/** Header shared by the three dashboard pages. On phones the buttons carry on from the green top bar. */
export function DashboardHeader({ year }: { year: number }) {
  const path = usePathname();
  return (
    <div className="-mx-4 -mt-6 bg-leaf-700 px-4 pt-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-0 lg:flex lg:items-center lg:justify-between lg:bg-transparent lg:p-0 lg:pr-14">
      <h1 className="sr-only lg:not-sr-only">
        Dashboard<span className="text-stone-400"> {year}</span>
      </h1>
      <nav aria-label="Dashboard pages" className="no-print flex gap-1.5 min-[360px]:gap-2">
        {TABS.map((t) => {
          const on = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-10 flex-auto items-center justify-center rounded-lg border px-1 text-xs min-[360px]:px-2 min-[360px]:text-[13px] font-medium whitespace-nowrap transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] sm:px-4 sm:text-sm ${
                on
                  ? "border-white bg-white text-[#1f5e3b] lg:border-transparent lg:bg-leaf-700 lg:text-white"
                  : "border-white/35 text-white hover:bg-white/10 lg:border-soil-300 lg:bg-surface lg:text-leaf-900 lg:hover:border-stone-400 lg:hover:bg-soil-50"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
