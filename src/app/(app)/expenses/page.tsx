import Link from "next/link";
import { AddButton, ExcelButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Stat } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { ENTITIES } from "@/lib/entities";
import { getYear, loadYear, monthOf } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { PERSONAL_PAID_WITH } from "@/lib/constants";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ month?: string; show?: string }> }) {
  const sp = await searchParams;
  const month = parseMonth(sp.month);
  const missingOnly = sp.show === "missing";
  const d = await loadYear(await getYear());
  let rows = d.expenses;
  if (month != null) rows = rows.filter((e) => monthOf(e.date) === month);
  if (missingOnly) rows = rows.filter((e) => !e.fileId);
  const total = rows.reduce((a, e) => a + e.amount, 0);
  const missing = rows.filter((e) => !e.fileId).length;

  return (
    <div>
      <PageHeader title={`Expenses ${d.year}`} intro={ENTITIES.expenses.intro} actions={<><ExcelButton kind="expenses" year={d.year} month={month} show={missingOnly ? "missing" : undefined} /><AddButton href="/new/expenses" label="Add expense" /></>} />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Expenses shown" value={money(total)} note={`${rows.length} entries`} />
        <Stat label="Missing a receipt" value={String(missing)} tone={missing ? "amber" : "green"} />
      </div>
      <div className="no-print mb-3 flex gap-3 text-sm">
        <Link href={month != null ? `/expenses?month=${month + 1}` : "/expenses"} className={!missingOnly ? "font-semibold" : "link"}>All</Link>
        <Link href={`/expenses?show=missing${month != null ? `&month=${month + 1}` : ""}`} className={missingOnly ? "font-semibold" : "link"}>Missing receipt</Link>
      </div>
      <MonthFilter path="/expenses" month={month} extra={missingOnly ? { show: "missing" } : {}} />
      {rows.length === 0 ? (
        <Empty>No expenses here yet. Snap a receipt and tap “Add expense”.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Date" }, { label: "Vendor" }, { label: "What" }, { label: "Category" }, { label: "Amount", num: true }, { label: "Paid with" }, { label: "Receipt" }, { label: "" }]}
          rows={rows.map((e) => ({
            key: e.id,
            cells: [
              fmtDate(e.date),
              e.vendor ?? "",
              e.description ?? "",
              e.category ?? <span className="pill pill-amber">No category</span>,
              e.amount < 0 ? <span key="a">{money(e.amount)} <span className="pill pill-grey">Refund</span></span> : money(e.amount),
              e.paidWith && PERSONAL_PAID_WITH.includes(e.paidWith) ? <span className="pill pill-amber">{e.paidWith}</span> : (e.paidWith ?? ""),
              e.fileId ? <FileLink id={e.fileId} /> : <span className="pill pill-red">Missing</span>,
              <EditLink key="e" entity="expenses" id={e.id} />,
            ],
          }))}
        />
      )}
    </div>
  );
}
