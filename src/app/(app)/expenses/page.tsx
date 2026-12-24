import { AddButton, ExcelButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Segments, Stat, Stats } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { Toolbar } from "@/components/Toolbar";
import { ENTITIES } from "@/lib/entities";
import { getYear, loadYear, monthOf } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { PERSONAL_PAID_WITH, withName } from "@/lib/constants";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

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
      <PageHeader history title={`Expenses ${d.year}`} intro={ENTITIES.expenses.intro} actions={<><ExcelButton kind="expenses" year={d.year} month={month} show={missingOnly ? "missing" : undefined} /><AddButton href="/new/expenses" label="Add expense" /></>} />
      <SearchBox scope="expenses" barClass="mb-6" />
      <Stats>
        <Stat label="Expenses shown" value={money(total)} note={`${rows.length} entries`} />
        <Stat label="Missing a receipt" value={String(missing)} tone={missing ? "amber" : "green"} />
      </Stats>
      <Toolbar>
        <Segments
          items={[
            { href: month != null ? `/expenses?month=${month + 1}` : "/expenses", label: "All", on: !missingOnly },
            { href: `/expenses?show=missing${month != null ? `&month=${month + 1}` : ""}`, label: "Missing receipt", on: missingOnly },
          ]}
        />
        <MonthFilter path="/expenses" month={month} extra={missingOnly ? { show: "missing" } : {}} />
      </Toolbar>
      {rows.length === 0 ? (
        <Empty>No expenses here yet. Snap a receipt and tap “Add expense”.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Date" }, { label: "Vendor" }, { label: "What" }, { label: "Category" }, { label: "Amount", num: true }, { label: "Paid with" }, { label: "Receipt" }, { label: "" }]}
          rows={rows.map((e) => ({
            key: e.id,
            cells: [
              fmtDate(e.date),
              <span key="v" className="font-medium text-leaf-900">{e.vendor}</span>,
              <span key="w">{e.description}{e.kindName ? <> <span className="pill pill-grey">{e.kindName}</span></> : null}</span>,
              e.category ? withName(e.category, e.categoryName) : <span className="pill pill-amber">No category</span>,
              e.amount < 0 ? <span key="a">{money(e.amount)} <span className="pill pill-grey">Refund</span></span> : money(e.amount),
              e.paidWith && PERSONAL_PAID_WITH.includes(e.paidWith) ? <span className="pill pill-amber">{e.paidWith}</span> : (e.paidWith ?? ""),
              e.fileId ? <FileLink id={e.fileId} /> : <span className="pill pill-red">Missing</span>,
              <EditLink key="e" entity="expenses" id={e.id} />,
            ],
            phone: {
              href: `/edit/expenses/${e.id}`,
              date: e.date,
              title: e.vendor || e.description || e.category || "Expense",
              amount: money(e.amount),
              lines: [e.vendor ? e.description : null, [withName(e.category, e.categoryName), e.paidWith].filter(Boolean).join(" · ")],
              foot: (
                <>
                  {e.fileId ? <FileLink id={e.fileId} label="View receipt" /> : <span className="pill pill-red">Missing receipt</span>}
                  {e.category ? null : <span className="pill pill-amber">No category</span>}
                  {e.paidWith && PERSONAL_PAID_WITH.includes(e.paidWith) ? <span className="pill pill-amber">Personal</span> : null}
                  {e.amount < 0 ? <span className="pill pill-grey">Refund</span> : null}
                  {e.kindName ? <span className="pill pill-grey">{e.kindName}</span> : null}
                </>
              ),
            },
          }))}
        />
      )}
      <HistoryBox section="expenses" />
    </div>
  );
}
