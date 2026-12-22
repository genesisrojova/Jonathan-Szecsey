import { AddButton, ExcelButton, EditLink, Empty, PageHeader, ResponsiveTable, Stat, Stats } from "@/components/ui";
import { MonthFilter, parseMonth } from "@/components/MonthFilter";
import { Toolbar } from "@/components/Toolbar";
import { ENTITIES } from "@/lib/entities";
import { getYear, loadYear, monthOf } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import Link from "next/link";

export const metadata = { title: "Mileage" };

export default async function MileagePage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const month = parseMonth((await searchParams).month);
  const d = await loadYear(await getYear());
  const rows = month == null ? d.trips : d.trips.filter((t) => monthOf(t.date) === month);
  const miles = rows.reduce((a, t) => a + t.miles, 0);
  const deduction = rows.reduce((a, t) => a + (t.deduction ?? 0), 0);
  const noRate = rows.some((t) => t.rate == null);
  return (
    <div>
      <PageHeader art="truck" title={`Mileage ${d.year}`} intro={ENTITIES.mileage.intro} actions={<><ExcelButton kind="mileage" year={d.year} month={month} /><AddButton href="/new/mileage" label="Add trip" /></>} />
      <Stats>
        <Stat label="Miles" value={miles.toLocaleString("en-US", { maximumFractionDigits: 1 })} note={`${rows.length} trips`} />
        <Stat label="Deduction" value={money(deduction)} />
      </Stats>
      <p className="notice mb-6">
        Use either this mileage log or actual truck costs (fuel, repairs), not both. The CPA picks. IRS rates are set in <Link href="/settings" className="link">Settings</Link>; the 2027 rate is a placeholder until the IRS publishes it.
        {noRate ? " Some trips are before the first rate in Settings, so they have no deduction yet." : ""}
      </p>
      <Toolbar>
        <MonthFilter path="/mileage" month={month} />
      </Toolbar>
      {rows.length === 0 ? (
        <Empty art="truck">No trips logged yet.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Date" }, { label: "From" }, { label: "To" }, { label: "Purpose" }, { label: "Miles", num: true }, { label: "Rate", num: true }, { label: "Deduction", num: true }, { label: "" }]}
          rows={rows.map((t) => ({
            key: t.id,
            cells: [
              fmtDate(t.date),
              t.fromPlace ?? "",
              t.toPlace ?? "",
              t.purpose ?? "",
              String(t.miles),
              t.rate != null ? `$${t.rate}` : <span className="pill pill-amber">No rate</span>,
              money(t.deduction),
              <EditLink key="e" entity="mileage" id={t.id} />,
            ],
            phone: {
              href: `/edit/mileage/${t.id}`,
              date: t.date,
              title: t.purpose || t.toPlace || "Trip",
              amount: `${t.miles} mi`,
              lines: [
                [t.fromPlace, t.toPlace].filter(Boolean).join(" to "),
                t.rate != null ? `${money(t.deduction)} deduction at $${t.rate} a mile` : null,
              ],
              foot: t.rate == null ? <span className="pill pill-amber">No rate</span> : null,
            },
          }))}
        />
      )}
    </div>
  );
}
