import Link from "next/link";
import { MONTHS } from "@/lib/constants";
import { getYear, loadYear, monthlySummary } from "@/lib/reports";
import { money, pct } from "@/lib/format";
import { DashboardHeader } from "@/components/DashboardTabs";

export const metadata = { title: "Month by month" };

function Row({ label, months, total, bold, tone }: { label: string; months: number[]; total: number; bold?: boolean; tone?: boolean }) {
  return (
    <tr className={bold ? "font-semibold" : ""}>
      <td className="sticky left-0 bg-white whitespace-nowrap">{label}</td>
      {months.map((v, i) => (
        <td key={i} className={`num ${tone && v < 0 ? "text-clay-700" : ""}`}>{v ? money(v) : <span className="text-stone-300">-</span>}</td>
      ))}
      <td className={`num bg-soil-50 ${tone && total < 0 ? "text-clay-700" : ""}`}>{money(total)}</td>
    </tr>
  );
}

export default async function MonthByMonth() {
  const year = await getYear();
  const d = await loadYear(year);
  const m = monthlySummary(d);
  return (
    <div className="space-y-4">
      <DashboardHeader year={year} />
      <div className="card overflow-x-auto p-0!">
        {/* Tighter rows so the whole table fits on one screen. */}
        <table className="table min-w-[980px] text-xs sm:text-[13px] [&_td]:px-2! [&_td]:py-[3px]! sm:[&_td]:py-1! [&_th]:px-2! [&_th]:py-1.5!">
          <thead>
            <tr>
              <th className="sticky left-0 bg-sky-50"></th>
              {MONTHS.map((x) => <th key={x} className="num">{x}</th>)}
              <th className="num">Year</th>
            </tr>
          </thead>
          <tbody>
            <tr><td colSpan={14} className="bg-leaf-50 text-[11px] font-bold tracking-wide text-leaf-800 uppercase">Money in</td></tr>
            {m.income.filter((r) => r.total).map((r) => <Row key={r.name} label={r.name} months={r.months} total={r.total} />)}
            <Row label="Total money in" months={m.totalIn} total={m.yearIn} bold />
            <tr><td colSpan={14} className="bg-leaf-50 text-[11px] font-bold tracking-wide text-leaf-800 uppercase">Money out</td></tr>
            {m.expense.filter((r) => r.total).map((r) => <Row key={r.name} label={r.name} months={r.months} total={r.total} />)}
            <Row label="Total money out" months={m.totalOut} total={m.yearOut} bold />
            <tr><td colSpan={14} className="bg-leaf-50 py-0.5"></td></tr>
            <Row label="Profit" months={m.profit} total={m.yearProfit} bold tone />
            <Row label="Rough tax set-aside" months={m.setAside} total={m.yearSetAside} />
            <Row label="Memo: equipment bought" months={m.equipmentByMonth} total={m.yearEquipment} />
          </tbody>
        </table>
      </div>
      <p className="text-xs text-stone-500 sm:hidden">Swipe the table sideways to see every month.</p>
      <details className="text-xs text-stone-500">
        <summary className="cursor-pointer font-medium text-stone-600">How these numbers are worked out</summary>
        <p className="mt-1">
          Set-aside = profit × (self-employment {pct(d.settings.seTaxRate)} × 92.35% + federal {pct(d.settings.federalRate)} + Georgia {pct(d.settings.stateRate)}). These rates are placeholders in <Link href="/settings" className="link">Settings</Link> for the CPA to confirm. Equipment is not in profit; the CPA decides how to deduct it. Monthly set-aside counts only profitable months; the year figure uses full-year profit. Categories with no money in or out are hidden.
        </p>
      </details>
    </div>
  );
}
