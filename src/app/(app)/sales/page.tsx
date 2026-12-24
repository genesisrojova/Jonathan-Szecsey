import { markPaid } from "@/app/actions";
import { AddButton, ExcelButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Segments, Stat, Stats } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { Toolbar } from "@/components/Toolbar";
import { ENTITIES } from "@/lib/entities";
import { amountOwed, getYear, loadYear, monthOf, saleStatus } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SettingField } from "@/components/SettingField";
import { reminderLink } from "@/lib/email";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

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
      <PageHeader history title={`Sales ${d.year}`} intro={ENTITIES.sales.intro} actions={<><ExcelButton kind="sales" year={d.year} month={month} show={unpaidOnly ? "unpaid" : undefined} /><AddButton href="/new/sales" label="Add sale" /></>} />
      <SearchBox scope="sales" barClass="mb-6" />
      <Stats>
        <Stat label="Sales shown" value={money(total)} note={`${rows.length} entries`} />
        <Stat label="Unpaid" value={money(unpaid.reduce((a, s) => a + amountOwed(s, d), 0))} tone={unpaid.length ? "amber" : undefined} note={`${unpaid.length} invoices`} />
        <Stat label="Overdue" value={money(overdue.reduce((a, s) => a + amountOwed(s, d), 0))} tone={overdue.length ? "red" : undefined} note={`${overdue.length} past their due date`} />
      </Stats>
      <Toolbar>
        <Segments
          items={[
            { href: month != null ? `/sales?month=${month + 1}` : "/sales", label: "All", on: !unpaidOnly },
            { href: `/sales?show=unpaid${month != null ? `&month=${month + 1}` : ""}`, label: "Unpaid only", on: unpaidOnly },
          ]}
        />
        <MonthFilter path="/sales" month={month} extra={extra} />
      </Toolbar>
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
            { label: "Invoice" },
            { label: "" },
          ]}
          rows={rows.map((s) => {
            const c = s.customerId ? d.customerById.get(s.customerId) : null;
            const st = saleStatus(s);
            const customer = c ? c.name : <span className="pill pill-amber">No customer</span>;
            const status =
              st.state === "credit" ? (
                <span className="pill pill-grey">Credit</span>
              ) : st.state === "paid" ? (
                <span className="pill pill-green">Paid {fmtDate(st.on)}</span>
              ) : st.state === "overdue" ? (
                <span className="pill pill-red">Overdue {st.days}d</span>
              ) : st.state === "due" ? (
                <span className="pill pill-amber">{st.days === 0 ? "Due today" : `Due ${fmtDate(st.on)}`}</span>
              ) : (
                <span className="pill pill-amber">Unpaid {st.days}d</span>
              );
            const kind = s.kindName ? <span className="pill pill-grey">{s.kindName}</span> : null;
            const open = st.state !== "credit" && st.state !== "paid";
            const reminder = open && c ? reminderLink(c, { ...s, amount: amountOwed(s, d) }) : null;
            const actions = open ? (
              <>
                <form action={markPaid}>
                  <input type="hidden" name="id" value={s.id} />
                  <button className="btn-secondary btn-small">Mark paid today</button>
                </form>
                {reminder ? <a href={reminder} className="link text-[13px]">Email reminder</a> : null}
              </>
            ) : null;
            const files = (
              <>
                <a href={`/invoice/${s.id}`} target="_blank" rel="noopener" className="link">PDF</a>
                <FileLink id={s.fileId} />
              </>
            );
            return {
              key: s.id,
              tone: st.state === "overdue" ? "red" : undefined,
              cells: [
                fmtDate(s.date),
                <span key="c" className="font-medium text-leaf-900">{customer}</span>,
                <span key="w" className="line-clamp-2">{s.description}{s.invoiceNo ? <span className="text-stone-500"> · #{s.invoiceNo}</span> : null}</span>,
                money(s.amount),
                <span key="s" className="flex flex-wrap items-center gap-2">{status}{kind}{actions}</span>,
                <span key="f" className="flex flex-wrap gap-2">{files}</span>,
                <EditLink key="e" entity="sales" id={s.id} />,
              ],
              phone: {
                href: `/edit/sales/${s.id}`,
                date: s.date,
                title: customer,
                amount: money(s.amount),
                lines: [<>{s.description}{s.invoiceNo ? ` · #${s.invoiceNo}` : ""}</>],
                foot: <>{status}{kind}{actions}{files}</>,
              },
            };
          })}
        />
      )}
      <SettingsPanel title="Details on your invoices" section="sales">
        <SettingField name="address" label="Business address" value={d.settings.address} />
        <SettingField name="phone" label="Phone" value={d.settings.phone} />
        <SettingField name="email" label="Business email" value={d.settings.email} />
        <SettingField name="paymentApps" label="Apps used to get paid" value={d.settings.paymentApps} hint="For example Zelle, Venmo, Square. Printed under Ways to pay." />
      </SettingsPanel>
      <HistoryBox section="sales" />
    </div>
  );
}
