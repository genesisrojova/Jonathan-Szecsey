import Link from "next/link";
import { MONTHS } from "@/lib/constants";

export function MonthFilter({ path, month, extra }: { path: string; month: number | null; extra?: Record<string, string> }) {
  const q = (m: number | null) => {
    const p = new URLSearchParams(extra);
    if (m != null) p.set("month", String(m + 1));
    const s = p.toString();
    return s ? `${path}?${s}` : path;
  };
  const cls = (on: boolean) => `whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-leaf-700 text-white" : "bg-white text-stone-700 border border-stone-200"}`;
  return (
    <div className="no-print -mx-3 mb-4 flex gap-1.5 overflow-x-auto px-3 pb-1">
      <Link href={q(null)} className={cls(month == null)}>All year</Link>
      {MONTHS.map((m, i) => (
        <Link key={m} href={q(i)} className={cls(month === i)}>{m}</Link>
      ))}
    </div>
  );
}

export function parseMonth(v: string | undefined) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n - 1 : null;
}
