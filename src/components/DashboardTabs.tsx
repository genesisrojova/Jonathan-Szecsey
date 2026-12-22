"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Overview" },
  { href: "/dashboard/months", label: "Month by month" },
  { href: "/dashboard/to-do", label: "To-do & email" },
];

/** Header shared by the three dashboard pages. On phones the tabs carry on from the green top bar. */
export function DashboardHeader({ year }: { year: number }) {
  const path = usePathname();
  return (
    <div className="-mx-4 -mt-6 bg-leaf-700 px-2 sm:-mx-8 sm:px-6 lg:mx-0 lg:mt-0 lg:flex lg:items-end lg:justify-between lg:border-b lg:border-soil-200 lg:bg-transparent lg:px-0">
      <h1 className="sr-only lg:not-sr-only lg:pb-4!">
        Dashboard<span className="text-stone-400"> {year}</span>
      </h1>
      <nav aria-label="Dashboard pages" className="no-print flex justify-between lg:gap-7">
        {TABS.map((t) => {
          const on = path === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={on ? "page" : undefined}
              className={`-mb-px flex min-h-11 items-center border-b-2 px-2 text-sm font-medium whitespace-nowrap transition-colors lg:px-0.5 ${
                on
                  ? "border-wheat-500 text-white lg:border-leaf-700 lg:text-leaf-900"
                  : "border-transparent text-leaf-200 hover:text-white lg:text-stone-600 lg:hover:text-leaf-900"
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
