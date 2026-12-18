import Link from "next/link";
import { markPaid } from "@/app/actions";
import { AddButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Stat } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { ENTITIES } from "@/lib/entities";
import { daysBetween, getYear, loadYear, monthOf } from "@/lib/reports";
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
  if (unpaidOnly) rows = rows.filter((s) => !s.datePaid);
  const total = rows.reduce((a, s) => a + s.amount, 0);
  const unpaid = rows.filter((s) => !s.datePaid);
  const extra: Record<string, string> = unpaidOnly ? { show: "unpaid" } : {};

  return (
    <div>
      <PageHeader title={`Sales ${d.year}`} intro={ENTITIES.sales.intro} actions={<AddButton href="/new/sales" label="Add sale" />} />
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Sales shown" value={money(total)} note={`${rows.length} entries`} />
        <Stat label="Unpaid" value={money(unpaid.reduce((a, s) => a + s.amount, 0))} tone={unpaid.length ? "amber" : undefined} note={`${unpaid.length} invoices`} />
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
            const days = s.datePaid ? 0 : daysBetween(s.date);
            return {
              key: s.id,
              tone: !s.datePaid && days > 30 ? "red" : undefined,
              cells: [
                fmtDate(s.date),
                c ? c.name : <span className="pill pill-amber">No customer</span>,
                <span key="w" className="line-clamp-2">{s.description}{s.invoiceNo ? <span className="text-stone-500"> · #{s.invoiceNo}</span> : null}</span>,
                money(s.amount),
                s.datePaid ? (
                  <span className="pill pill-green">Paid {fmtDate(s.datePaid)}</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${days > 30 ? "pill-red" : "pill-amber"}`}>Unpaid {days}d</span>
                    <form action={markPaid}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="btn-secondary btn-small">Mark paid today</button>
                    </form>
                    {(() => {
                      const href = c ? reminderLink(c, s, d.settings.legalName) : null;
                      return href ? <a href={href} className="link text-xs">Email reminder</a> : null;
                    })()}
                  </span>
                ),
                <FileLink key="f" id={s.fileId} />,
                <EditLink key="e" entity="sales" id={s.id} />,
              ],
            };
          })}
        />
      )}
    </div>
  );
}
