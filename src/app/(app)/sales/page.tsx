import Link from "next/link";
import { markPaid } from "@/app/actions";
import { AddButton, ExcelButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Stat } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { ENTITIES } from "@/lib/entities";
import { amountOwed, getYear, loadYear, monthOf, saleStatus } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { reminderLink } from "@/lib/email";

export const metadata = { title: "Sales" };

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ month?: string; show?: string }> }) {
  const sp = await searchParams;
  const month = parseMonth(sp.month);
  const unpaidOnly = sp.show === "unpaid";
  const d = await loadYear(await getYear());
  let rows = d.sales;
  if (month != null) rows = rows.filter((s) => monthOf(s.date) === month);
  if (unpaidOnly) rows = rows.filter((s) => !s.datePaid && s.amount > 0);
  const total = rows.reduce((a, s) => a + s.amount, 0);
  const unpaid = rows.filter((s) => !s.datePaid && s.amount > 0);
  const overdue = unpaid.filter((s) => saleStatus(s).state === "overdue");
  const extra: Record<string, string> = unpaidOnly ? { show: "unpaid" } : {};

  return (
    <div>
      <PageHeader title={`Sales ${d.year}`} intro={ENTITIES.sales.intro} actions={<><ExcelButton kind="sales" year={d.year} month={month} show={unpaidOnly ? "unpaid" : undefined} /><AddButton href="/new/sales" label="Add sale" /></>} />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Sales shown" value={money(total)} note={`${rows.length} entries`} />
        <Stat label="Unpaid" value={money(unpaid.reduce((a, s) => a + amountOwed(s, d), 0))} tone={unpaid.length ? "amber" : undefined} note={`${unpaid.length} invoices`} />
        <Stat label="Overdue" value={money(overdue.reduce((a, s) => a + amountOwed(s, d), 0))} tone={overdue.length ? "red" : undefined} note={`${overdue.length} past their due date`} />
      </div>
      <div className="no-print mb-3 flex gap-3 text-sm">
        <Link href={month != null ? `/sales?month=${month + 1}` : "/sales"} className={!unpaidOnly ? "font-semibold" : "link"}>All</Link>
        <Link href={`/sales?show=unpaid${month != null ? `&month=${month + 1}` : ""}`} className={unpaidOnly ? "font-semibold" : "link"}>Unpaid only</Link>
      </div>
      <MonthFilter path="/sales" month={month} extra={extra} />
      {rows.length === 0 ? (
        <Empty>No sales here yet. Tap “Add sale” after each delivery.</Empty>
      ) : (
        <ResponsiveTable
          head={[
            { label: "Date" },
            { label: "Customer" },
            { label: "What" },
            { label: "Amount", num: true },
            { label: "Status" },
            { label: "Invoice", hideOnPhone: true },
            { label: "" },
          ]}
          rows={rows.map((s) => {
            const c = s.customerId ? d.customerById.get(s.customerId) : null;
            const st = saleStatus(s);
            return {
              key: s.id,
              tone: st.state === "overdue" ? "red" : undefined,
              cells: [
                fmtDate(s.date),
                c ? c.name : <span className="pill pill-amber">No customer</span>,
                <span key="w" className="line-clamp-2">{s.description}{s.invoiceNo ? <span className="text-stone-500"> · #{s.invoiceNo}</span> : null}</span>,
                money(s.amount),
                st.state === "credit" ? (
                  <span className="pill pill-grey">Credit</span>
                ) : st.state === "paid" ? (
                  <span className="pill pill-green">Paid {fmtDate(st.on)}</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-2">
                    {st.state === "overdue" ? (
                      <span className="pill pill-red">Overdue {st.days}d</span>
                    ) : st.state === "due" ? (
                      <span className="pill pill-amber">{st.days === 0 ? "Due today" : `Due ${fmtDate(st.on)}`}</span>
                    ) : (
                      <span className="pill pill-amber">Unpaid {st.days}d</span>
                    )}
                    <form action={markPaid}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="btn-secondary btn-small">Mark paid today</button>
                    </form>
                    {(() => {
                      const href = c ? reminderLink(c, { ...s, amount: amountOwed(s, d) }, d.settings.legalName) : null;
                      return href ? <a href={href} className="link text-xs">Email reminder</a> : null;
                    })()}
                  </span>
                ),
                <span key="f" className="flex flex-wrap gap-2">
                  <a href={`/invoice/${s.id}`} target="_blank" rel="noopener" className="link text-xs">PDF</a>
                  <FileLink id={s.fileId} />
                </span>,
                <EditLink key="e" entity="sales" id={s.id} />,
              ],
            };
          })}
        />
      )}
    </div>
  );
}
