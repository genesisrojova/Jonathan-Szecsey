import Link from "next/link";
import { checks, getYear, loadYear, monthlySummary, upcomingDeadlines } from "@/lib/reports";
import { money, pct } from "@/lib/format";
import { attentionItems } from "@/lib/attention";
import { Art } from "@/components/Art";
import { AttentionList } from "@/components/AttentionList";
import { DashboardHeader } from "@/components/DashboardTabs";
import { Icon } from "@/components/Icon";
import { DateLeaf, Money } from "@/components/ui";
import { YearChart } from "@/components/YearChart";
import { QUICK_ADD } from "@/components/quick-add";

export const metadata = { title: "Dashboard" };

// Kept short so the whole page fits on one screen. The rest is on the other dashboard tabs.
const SHOW_TODO = 3;
const SHOW_DUE = 3;

function Figure({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[13px] text-leaf-100 sm:text-sm">
        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
        {label}
      </div>
      <div className="mt-0.5 text-[17px] font-semibold tracking-[-0.01em] sm:text-xl"><Money value={value} /></div>
    </div>
  );
}

export default async function Dashboard() {
  const year = await getYear();
  const [d, deadlines] = await Promise.all([loadYear(year), upcomingDeadlines(30)]);
  const m = monthlySummary(d);
  const todo = attentionItems(checks(d));

  return (
    <div>
      <DashboardHeader year={year} />

      <section className="-mx-4 grid gap-3 bg-leaf-700 px-4 pt-4 pb-3 text-white sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-6 lg:gap-6 xl:grid-cols-[1fr_1.35fr] xl:gap-12 lg:rounded-2xl lg:p-8">
        <div className="relative flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-medium text-leaf-100!">{m.yearProfit < 0 ? "Loss" : "Profit"} in {year}</h2>
            <div className="mt-1 text-[44px] leading-none font-semibold tracking-[-0.035em] sm:text-[56px] xl:text-[50px]"><Money value={money(m.yearProfit)} /></div>
          </div>
          <Art name="farmer" eager className="absolute -top-2 right-0 h-20 w-20 lg:-top-3 lg:h-24 lg:w-24" />
          <div>
            <div className="grid grid-cols-3 gap-3 border-t border-white/15 pt-3 lg:pt-4">
              <Figure label="Money in" value={money(m.yearIn)} dot="bg-leaf-200" />
              <Figure label="Money out" value={money(m.yearOut)} dot="bg-wheat-500" />
              <Figure label="Tax set-aside" value={money(m.yearSetAside)} dot="bg-sky-200" />
            </div>
            <p className="mt-3 hidden text-[13px] leading-relaxed text-leaf-200 lg:block">
              Money out includes mileage and paid help. The set-aside is {pct(m.setAsideRate)} of profit, a rough guess to move to savings.
            </p>
          </div>
        </div>
        <YearChart totalIn={m.totalIn} totalOut={m.totalOut} />
      </section>

      <nav aria-label="Add a record" className="no-print grid grid-cols-4 gap-2 py-3 lg:gap-4 lg:py-6">
        {QUICK_ADD.map((q) => (
          <Link
            key={q.entity}
            href={`/new/${q.entity}?back=/`}
            className="group flex flex-col items-center gap-1 rounded-2xl bg-soil-50 px-1 pt-2.5 pb-2 text-center transition-colors hover:bg-soil-100 active:bg-soil-100 lg:flex-row lg:gap-4 lg:px-5 lg:py-3.5 lg:text-left"
          >
            <Art name={q.art} eager className="h-10 w-10 transition-transform group-hover:-translate-y-0.5 lg:h-12 lg:w-12" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-leaf-900 lg:text-base"><span className="sr-only">Add </span>{q.label}</span>
              <span className="hidden text-[13px] leading-snug text-stone-500 xl:block">{q.note}</span>
            </span>
            <Icon name="plus" className="hidden h-4 w-4 text-leaf-700 xl:block" />
          </Link>
        ))}
      </nav>

      <div className="grid gap-3 lg:grid-cols-2 lg:gap-12">
        <section>
          <div className="mb-1 flex min-h-9 items-center justify-between gap-2">
            <h2>Needs attention</h2>
            {todo.length > SHOW_TODO && <Link href="/dashboard/to-do" className="link text-sm">See all {todo.length}</Link>}
          </div>
          <AttentionList items={todo.slice(0, SHOW_TODO)} short />
        </section>
        <section>
          <div className="mb-1 flex min-h-9 items-center justify-between gap-2">
            <h2>Due in the next 30 days</h2>
            <Link href="/deadlines" className="link text-sm">All deadlines</Link>
          </div>
          {deadlines.length === 0 ? (
            <div className="flex items-center gap-4 py-2">
              <Art name="calendar" className="h-14 w-14" />
              <p className="text-[15px] text-stone-600">Nothing due.</p>
            </div>
          ) : (
            <ul className="divide-y divide-soil-100">
              {deadlines.slice(0, SHOW_DUE).map((x) => (
                <li key={x.id} className="flex items-center gap-3 py-2">
                  <DateLeaf date={x.dueDate} tone={x.overdue ? "red" : undefined} />
                  <span className="text-[15px] leading-snug">
                    {x.overdue ? <span className="font-semibold text-clay-700">Late: </span> : null}
                    {x.what}
                  </span>
                </li>
              ))}
              {deadlines.length > SHOW_DUE && (
                <li className="py-2"><Link href="/deadlines" className="text-sm font-medium text-stone-600 hover:underline">{deadlines.length - SHOW_DUE} more</Link></li>
              )}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
