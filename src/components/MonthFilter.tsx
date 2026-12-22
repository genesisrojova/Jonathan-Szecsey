import Link from "next/link";
import { MONTHS } from "@/lib/constants";
import { ScrollToCurrent } from "./ScrollToCurrent";

export function MonthFilter({ path, month, extra }: { path: string; month: number | null; extra?: Record<string, string> }) {
  const q = (m: number | null) => {
    const p = new URLSearchParams(extra);
    if (m != null) p.set("month", String(m + 1));
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
  const cls = (on: boolean) =>
    `inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap ${on ? "bg-leaf-700 text-white" : "text-stone-600 hover:bg-soil-50 hover:text-leaf-900"}`;
  return (
    <ScrollToCurrent className="no-print no-scrollbar -mx-4 flex min-w-0 gap-0.5 overflow-x-auto px-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
      <Link href={q(null)} aria-current={month == null ? "true" : undefined} className={cls(month == null)}>All year</Link>
      {MONTHS.map((m, i) => (
        <Link key={m} href={q(i)} aria-current={month === i ? "true" : undefined} className={cls(month === i)}>{m}</Link>
      ))}
    </ScrollToCurrent>
  );
}

export function parseMonth(v: string | undefined) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n - 1 : null;
}
