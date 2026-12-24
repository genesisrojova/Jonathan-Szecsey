import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveSalesTaxFiling } from "@/app/actions";
import { PageHeader } from "@/components/ui";
import { MONTHS } from "@/lib/constants";
import { getYear, loadYear, salesTaxSummary } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Sales tax" };

type Filing = typeof schema.salesTaxFilings.$inferSelect;

function FilingForm({ year, period, f }: { year: number; period: string; f?: Filing }) {
  return (
    <form action={saveSalesTaxFiling} className="flex items-center gap-1.5">
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="period" value={period} />
      <input name="filedOn" type="date" defaultValue={f?.filedOn ?? ""} aria-label="Filed on" className="input-small w-36" />
      <input name="paid" inputMode="decimal" defaultValue={f?.paid ?? ""} placeholder="Paid $" aria-label="Paid" className="input-small w-20" />
      <input name="confirmation" defaultValue={f?.confirmation ?? ""} placeholder="Confirmation #" aria-label="Confirmation number" className="input-small w-32" />
      <button className="btn-secondary btn-small">Save</button>
    </form>
  );
}

export default async function SalesTaxPage() {
  const year = await getYear();
  const [d, filings] = await Promise.all([loadYear(year), db.select().from(schema.salesTaxFilings).where(eq(schema.salesTaxFilings.year, year))]);
  const st = salesTaxSummary(d);
  const byPeriod = new Map(filings.map((f) => [f.period, f]));
  const freq = d.settings.salesTaxFrequency;
  const showMonthly = freq !== "Quarterly" && freq !== "Annual";

  return (
    <div className="space-y-6">
      <PageHeader
        history
        title={`Sales tax ${year}`}
        intro="Only needed if the CPA says to register for Georgia sales tax. Sales to restaurants with an ST-5 on file are resale, not taxable. Returns are usually due the 20th of the month after the period (CPA to confirm)."
      />
      <SearchBox scope="salesTax" barClass="mb-6" />
      <div className="rounded-xl bg-soil-50 px-4 py-3 text-sm">
        Filing frequency: <strong>{freq}</strong>. Change it in <Link href="/settings" className="link">Settings</Link> once Georgia DOR assigns one.
      </div>

      {showMonthly && (
        <section className="overflow-x-auto rounded-2xl border border-soil-200">
          <table className="table [&_td]:align-middle">
            <thead>
              <tr>
                <th>Month</th><th className="num">All sales</th><th className="num">Taxable</th><th className="num">Resale / exempt</th><th className="num">Tax collected</th><th>Return due</th><th>Filed / paid</th>
              </tr>
            </thead>
            <tbody>
              {st.months.map((m, i) => (
                <tr key={i} id={`p-${String(i + 1).padStart(2, "0")}`}>
                  <td>{MONTHS[i]}</td>
                  <td className="num">{money(m.all)}</td>
                  <td className="num">{money(m.taxable)}</td>
                  <td className="num">{money(m.exempt)}</td>
                  <td className="num">{money(m.collected)}</td>
                  <td className="whitespace-nowrap">{fmtDate(m.due)}</td>
                  <td><FilingForm year={year} period={String(i + 1).padStart(2, "0")} f={byPeriod.get(String(i + 1).padStart(2, "0"))} /></td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td>Year</td><td className="num">{money(st.year.all)}</td><td className="num">{money(st.year.taxable)}</td><td className="num">{money(st.year.exempt)}</td><td className="num">{money(st.year.collected)}</td><td></td><td></td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <section>
        <h2 className="mb-3">By quarter</h2>
        <div className="overflow-x-auto rounded-2xl border border-soil-200">
          <table className="table [&_td]:align-middle">
            <thead>
              <tr>
                <th>Quarter</th><th className="num">All sales</th><th className="num">Taxable</th><th className="num">Resale / exempt</th><th className="num">Tax collected</th><th>Return due</th>{!showMonthly && <th>Filed / paid</th>}
              </tr>
            </thead>
            <tbody>
              {st.quarters.map((q, i) => (
                <tr key={i} id={`p-Q${i + 1}`}>
                  <td>Q{i + 1}</td>
                  <td className="num">{money(q.all)}</td>
                  <td className="num">{money(q.taxable)}</td>
                  <td className="num">{money(q.exempt)}</td>
                  <td className="num">{money(q.collected)}</td>
                  <td className="whitespace-nowrap">{fmtDate(q.due)}</td>
                  {!showMonthly && <td><FilingForm year={year} period={`Q${i + 1}`} f={byPeriod.get(`Q${i + 1}`)} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <HistoryBox section="salesTax" />
    </div>
  );
}
