import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { checks, getYear, loadYear, monthlySummary, salesPaid } from "@/lib/reports";
import { money, pct } from "@/lib/format";
import { attentionItems } from "@/lib/attention";
import { AttentionList } from "@/components/AttentionList";
import { Icon } from "@/components/Icon";
import { DashboardHeader } from "@/components/DashboardTabs";
import { SearchBox } from "@/components/SearchBox";
import { Money } from "@/components/ui";
import { YearChart } from "@/components/YearChart";

export const metadata = { title: "Dashboard" };

// Kept short so the whole page fits on one screen. The rest is on the other dashboard tabs, and dates are under the bell.
const SHOW_TODO = 4;

function Figure({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[13px] text-leaf-100 sm:text-sm">
        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </div>
      <div className="mt-0.5 text-base font-semibold tracking-[-0.01em] sm:text-xl"><Money value={value} /></div>
    </div>
  );
}

export default async function Dashboard() {
  // A new person starts with the short setup. They can skip it, and open it again from Settings.
  const me = await requireUser();
  if (!me.welcomed) redirect("/welcome");
  const year = await getYear();
  const d = await loadYear(year);
  const m = monthlySummary(d);
  const c = checks(d);
  const todo = attentionItems(c, me.twoStep);

  return (
    <div>
      <DashboardHeader year={year} />
      <SearchBox scope="all" barClass="-mx-4 bg-leaf-700 px-4 pt-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-5 lg:bg-transparent lg:p-0" />

      <section className="-mx-4 grid gap-3 bg-leaf-700 px-4 pt-4 pb-3 text-white sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-5 lg:gap-6 xl:grid-cols-[1fr_1.35fr] xl:gap-12 lg:rounded-2xl lg:p-6">
        <div className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-leaf-100!">Sales in {year}</h2>
            <div className="mt-1 text-[34px] leading-none font-semibold tracking-[-0.03em] sm:text-[40px]"><Money value={money(m.yearIn)} /></div>
            {/* Of those sales: what has come in and what customers still owe. */}
            <Link href="/sales" className="mt-3 flex flex-wrap gap-x-4 rounded-lg bg-white/10 px-3 py-2 text-[13px] text-leaf-100 hover:bg-white/15 sm:text-sm">
              <span>Paid so far <strong className="font-semibold text-white tabular-nums">{money(salesPaid(d))}</strong></span>
              <span>Still owed <strong className="font-semibold text-white tabular-nums">{money(c.unpaidAmount)}</strong></span>
            </Link>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-3 lg:pt-4">
              <Figure label="Money out" value={money(m.yearOut)} dot="bg-wheat-500" />
              <Figure label="Tax set-aside" value={money(m.yearSetAside)} dot="bg-sky-200" />
            </div>
            <p className="mt-3 hidden text-[13px] leading-relaxed text-leaf-200 lg:block">
              Money out includes mileage and paid help. The set-aside is {pct(m.setAsideRate)} of sales minus money out, a rough guess to move to savings.
            </p>
          </div>
        </div>
        <YearChart totalIn={m.totalIn} totalOut={m.totalOut} />
      </section>

      <section className="pt-5 lg:pt-7">
        <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
          <h2>Needs attention</h2>
          {todo.length > SHOW_TODO && <Link href="/dashboard/to-do" className="btn-secondary btn-small">See all {todo.length}</Link>}
        </div>
        <AttentionList items={todo.slice(0, SHOW_TODO)} short />
      </section>

      {/* Always the last thing on the page, as in every section. */}
      <Link href="/history" className="no-print card mt-6 flex min-h-11 items-center gap-2 text-sm font-medium text-leaf-700 hover:bg-soil-50">
        <Icon name="history" className="h-5 w-5" />
        History
        <Icon name="back" className="ml-auto h-3.5 w-3.5 rotate-180" />
      </Link>
    </div>
  );
}
