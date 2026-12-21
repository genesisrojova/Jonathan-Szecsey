import Link from "next/link";
import { PageHeader, Stat } from "@/components/ui";
import { MONTHS } from "@/lib/constants";
import { checks, getYear, loadYear, monthlySummary, upcomingDeadlines } from "@/lib/reports";
import { fmtDate, money, pct, todayISO } from "@/lib/format";
import { MonthlyEmail } from "@/components/MonthlyEmail";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Dashboard" };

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

export default async function Dashboard() {
  const year = await getYear();
  const [d, deadlines] = await Promise.all([loadYear(year), upcomingDeadlines(30)]);
  const m = monthlySummary(d);
  const c = checks(d);
  // Default to last month when viewing this year.
  const [ty, tm] = todayISO().split("-").map(Number);
  const defaultMonth = year === ty ? Math.max(0, tm - 2) : year < ty ? 11 : 0;
  const todo = [
    c.overdueCount ? { href: "/sales?show=unpaid", text: `${c.overdueCount} invoices past their due date`, tone: "red" } : null,
    c.unpaidCount ? { href: "/sales?show=unpaid", text: `${c.unpaidCount} unpaid invoices (${money(c.unpaidAmount)})`, tone: "amber" } : null,
    c.missingReceipts ? { href: "/expenses?show=missing", text: `${c.missingReceipts} expenses missing a receipt`, tone: "amber" } : null,
    c.personalPaid ? { href: "/expenses", text: `${money(c.personalPaid)} of farm costs paid from personal accounts (tell the CPA)`, tone: "grey" } : null,
    c.unknownCustomer ? { href: "/sales", text: `${c.unknownCustomer} sales with no customer picked`, tone: "amber" } : null,
    c.customersNotSetUp ? { href: "/customers", text: `${c.customersNotSetUp} customers with new-buyer setup still to finish`, tone: "grey" } : null,
    c.st5Missing ? { href: "/customers", text: `${c.st5Missing} restaurants missing an ST-5 certificate`, tone: "red" } : null,
    c.workersNo1099Info ? { href: "/labor", text: `${c.workersNo1099Info} workers need a 1099 but have no W-9`, tone: "red" } : null,
  ].filter(Boolean) as { href: string; text: string; tone: string }[];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Dashboard ${year}`}
        intro="Updates itself from everything you enter. Read it once a month, about 15 minutes."
        actions={
          <>
            <Link href="/new/sales?back=/" className="btn"><Icon name="plus" />Sale</Link>
            <Link href="/new/expenses?back=/" className="btn"><Icon name="plus" />Expense</Link>
            <Link href="/new/mileage?back=/" className="btn-secondary"><Icon name="plus" />Trip</Link>
            <Link href="/new/labor?back=/" className="btn-secondary"><Icon name="plus" />Paid help</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Money in" value={money(m.yearIn)} />
        <Stat label="Money out" value={money(m.yearOut)} note="Includes mileage and paid help" />
        <Stat label="Profit" value={money(m.yearProfit)} tone={m.yearProfit < 0 ? "red" : "green"} />
        <Stat label="Rough tax set-aside" value={money(m.yearSetAside)} tone="amber" note={`${pct(m.setAsideRate)} of profit. Rough guess only; move this into savings.`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-semibold">Needs attention</h2>
          {todo.length === 0 ? (
            <p className="text-sm text-leaf-700">All clear.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {todo.map((t) => (
                <li key={t.text}><Link href={t.href} className={`pill ${t.tone === "red" ? "pill-red" : t.tone === "amber" ? "pill-amber" : "pill-grey"} hover:underline`}>{t.text}</Link></li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">Due in the next 30 days</h2>
          {deadlines.length === 0 ? (
            <p className="text-sm text-stone-500">Nothing due.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {deadlines.map((x) => (
                <li key={x.id} className="flex gap-2">
                  <span className={`w-24 shrink-0 font-semibold ${x.overdue ? "text-clay-700" : ""}`}>{fmtDate(x.dueDate)}{x.overdue ? " late" : ""}</span>
                  <span>{x.what}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/deadlines" className="link mt-2 inline-block text-sm">All deadlines</Link>
        </section>
      </div>

      <section className="card">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><Icon name="mail" className="h-4 w-4 text-sky-600" />Send by email</h2>
        <p className="mb-3 text-sm text-stone-600">
          Send a month&apos;s summary and receipts to your bookkeeper, your CPA, or yourself as a record.
          {d.settings.bookkeeperEmail ? null : <> Add an email for this in <Link href="/settings" className="link">Settings</Link> so it&apos;s filled in for you.</>}
          {" "}For the CPA, use the <Link href="/cpa" className="link">CPA packet</Link> page.
        </p>
        <MonthlyEmail
          year={year}
          defaultMonth={defaultMonth}
          to={d.settings.bookkeeperEmail}
          totalIn={m.totalIn}
          totalOut={m.totalOut}
          profit={m.profit}
          businessName={d.settings.legalName ?? "Abundant Harvest LLC"}
        />
      </section>

      <section className="card text-sm">
        <h2 className="mb-2 font-semibold">Jonathan&apos;s 3 habits</h2>
        <ol className="list-decimal space-y-1 pl-5 text-stone-700">
          <li><strong>Every purchase:</strong> pay with the business card, then tap + Expense and snap the receipt.</li>
          <li><strong>Every Thursday:</strong> add each delivery with + Sale, and log the miles with + Trip.</li>
          <li><strong>Once a month:</strong> by the 10th, check last month here (about 15 minutes), match it to the bank and card statements, and email the summary.</li>
        </ol>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Month by month</h2>
        <div className="card overflow-x-auto p-0 sm:p-0">
          <table className="table min-w-[1100px]">
            <thead>
              <tr>
                <th className="sticky left-0 bg-soil-50"></th>
                {MONTHS.map((x) => <th key={x} className="num">{x}</th>)}
                <th className="num">Year</th>
              </tr>
            </thead>
            <tbody>
              <tr><td colSpan={14} className="bg-leaf-50 text-xs font-bold tracking-wide text-leaf-800 uppercase">Money in</td></tr>
              {m.income.filter((r) => r.total || r.name !== "Uncategorized sales").map((r) => <Row key={r.name} label={r.name} months={r.months} total={r.total} />)}
              <Row label="Total money in" months={m.totalIn} total={m.yearIn} bold />
              <tr><td colSpan={14} className="bg-leaf-50 text-xs font-bold tracking-wide text-leaf-800 uppercase">Money out</td></tr>
              {m.expense.filter((r) => r.total).map((r) => <Row key={r.name} label={r.name} months={r.months} total={r.total} />)}
              <Row label="Total money out" months={m.totalOut} total={m.yearOut} bold />
              <tr><td colSpan={14} className="bg-leaf-50"></td></tr>
              <Row label="Profit" months={m.profit} total={m.yearProfit} bold tone />
              <Row label="Rough tax set-aside" months={m.setAside} total={m.yearSetAside} />
              <Row label="Memo: equipment bought" months={m.equipmentByMonth} total={m.yearEquipment} />
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-stone-500">
          Set-aside = profit × (self-employment {pct(d.settings.seTaxRate)} × 92.35% + federal {pct(d.settings.federalRate)} + Georgia {pct(d.settings.stateRate)}). These rates are placeholders in <Link href="/settings" className="link">Settings</Link> for the CPA to confirm. Equipment is not in profit; the CPA decides how to deduct it. Monthly set-aside counts only profitable months; the year figure uses full-year profit. Expense categories with no spending are hidden.
        </p>
      </section>
    </div>
  );
}
