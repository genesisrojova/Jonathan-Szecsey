import Link from "next/link";
import { checks, getYear, loadYear, monthlySummary, upcomingDeadlines } from "@/lib/reports";
import { fmtDate, money, pct } from "@/lib/format";
import { attentionItems, pillClass } from "@/lib/attention";
import { DashboardHeader } from "@/components/DashboardTabs";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Dashboard" };

// Kept short so the whole page fits on one screen. The rest is on the other dashboard tabs.
const SHOW_TODO = 3;
const SHOW_DUE = 3;

function Tile({ label, value, tone, note }: { label: string; value: string; tone?: "red" | "green" | "amber"; note?: string }) {
  const color = tone === "red" ? "text-clay-700" : tone === "green" ? "text-leaf-700" : tone === "amber" ? "text-wheat-700" : "text-leaf-900";
  const bar = tone === "red" ? "bg-clay-600" : tone === "green" ? "bg-leaf-600" : tone === "amber" ? "bg-wheat-500" : "bg-soil-200";
  return (
    <div className="relative overflow-hidden rounded-xl border border-soil-200/80 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(30,42,31,0.05)] sm:px-4 sm:py-3">
      <span className={`absolute inset-x-0 top-0 h-1 ${bar}`} aria-hidden="true" />
      <div className="text-[10px] font-semibold tracking-wider text-stone-500 uppercase sm:text-[11px]">{label}</div>
      <div className={`mt-0.5 text-lg font-semibold tabular-nums sm:text-2xl ${color}`}>{value}</div>
      {note && <div className="mt-0.5 hidden text-xs text-stone-500 sm:block">{note}</div>}
    </div>
  );
}

export default async function Dashboard() {
  const year = await getYear();
  const [d, deadlines] = await Promise.all([loadYear(year), upcomingDeadlines(30)]);
  const m = monthlySummary(d);
  const todo = attentionItems(checks(d));

  return (
    <div className="space-y-4">
      <DashboardHeader year={year} />

      <div className="no-print grid grid-cols-4 gap-2">
        <Link href="/new/sales?back=/" className="btn px-2 py-2 text-xs sm:text-sm"><Icon name="plus" className="h-4 w-4" />Sale</Link>
        <Link href="/new/expenses?back=/" className="btn px-2 py-2 text-xs sm:text-sm"><Icon name="plus" className="h-4 w-4" />Expense</Link>
        <Link href="/new/mileage?back=/" className="btn-secondary px-2 py-2 text-xs sm:text-sm"><Icon name="plus" className="h-4 w-4" />Trip</Link>
        <Link href="/new/labor?back=/" className="btn-secondary px-2 py-2 text-xs sm:text-sm"><Icon name="plus" className="h-4 w-4" />Help</Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Tile label="Money in" value={money(m.yearIn)} />
        <Tile label="Money out" value={money(m.yearOut)} note="Includes mileage and paid help" />
        <Tile label="Profit" value={money(m.yearProfit)} tone={m.yearProfit < 0 ? "red" : "green"} />
        <Tile label="Tax set-aside" value={money(m.yearSetAside)} tone="amber" note={`${pct(m.setAsideRate)} of profit. Rough guess; move to savings.`} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <section className="card py-3 sm:py-4">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Needs attention</h2>
            {todo.length > SHOW_TODO && <Link href="/dashboard/to-do" className="link text-sm">See all {todo.length}</Link>}
          </div>
          {todo.length === 0 ? (
            <p className="text-sm text-leaf-700">All clear.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {todo.slice(0, SHOW_TODO).map((t) => (
                <li key={t.text}><Link href={t.href} className={`pill ${pillClass(t.tone)} hover:underline`}>{t.text}</Link></li>
              ))}
              {todo.length > SHOW_TODO && (
                <li><Link href="/dashboard/to-do" className="text-xs font-medium text-stone-500 hover:underline">+ {todo.length - SHOW_TODO} more on the next page</Link></li>
              )}
            </ul>
          )}
        </section>
        <section className="card py-3 sm:py-4">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Due in the next 30 days</h2>
            <Link href="/deadlines" className="link text-sm">All deadlines</Link>
          </div>
          {deadlines.length === 0 ? (
            <p className="text-sm text-stone-500">Nothing due.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {deadlines.slice(0, SHOW_DUE).map((x) => (
                <li key={x.id} className="flex gap-2">
                  <span className={`w-24 shrink-0 font-semibold ${x.overdue ? "text-clay-700" : ""}`}>{fmtDate(x.dueDate)}{x.overdue ? " late" : ""}</span>
                  <span className="line-clamp-2">{x.what}</span>
                </li>
              ))}
              {deadlines.length > SHOW_DUE && (
                <li><Link href="/deadlines" className="text-xs font-medium text-stone-500 hover:underline">+ {deadlines.length - SHOW_DUE} more</Link></li>
              )}
            </ul>
          )}
        </section>
      </div>

      <Link href="/dashboard/months" className="no-print flex items-center justify-between rounded-xl border border-soil-200 bg-white px-4 py-2.5 text-sm font-semibold text-leaf-800 hover:bg-leaf-50">
        <span>Month by month numbers</span>
        <span aria-hidden="true">Next page &rarr;</span>
      </Link>
    </div>
  );
}
