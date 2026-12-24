import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { setChecklistStatus, startChecklistForYear } from "@/app/actions";
import { PageHeader, Stat, Stats } from "@/components/ui";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SettingField } from "@/components/SettingField";
import { BUSINESS_NAME, CHECKLIST_STATUS } from "@/lib/constants";
import { checks, cpaPacket, getYear, loadYear } from "@/lib/reports";
import { money } from "@/lib/format";
import Link from "next/link";
import { EmailFiles } from "@/components/EmailFiles";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "CPA packet" };

export default async function CpaPage() {
  const year = await getYear();
  const [d, list] = await Promise.all([
    loadYear(year),
    db.select().from(schema.cpaChecklist).where(eq(schema.cpaChecklist.year, year)).orderBy(asc(schema.cpaChecklist.sortOrder)),
  ]);
  const p = cpaPacket(d);
  const c = checks(d);
  const problems = [
    p.uncatIn ? `${money(p.uncatIn)} of sales have no category` : null,
    p.uncatOut ? `${money(p.uncatOut)} of expenses have no category` : null,
    c.missingReceipts ? `${c.missingReceipts} ${c.missingReceipts === 1 ? "expense is" : "expenses are"} missing a receipt` : null,
    c.unknownCustomer ? `${c.unknownCustomer} ${c.unknownCustomer === 1 ? "sale has" : "sales have"} no customer` : null,
    c.workersNo1099Info ? `${c.workersNo1099Info} ${c.workersNo1099Info === 1 ? "worker needs a 1099 but has" : "workers need a 1099 but have"} no W-9 on file` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-8">
      <PageHeader
        history
        title={`CPA packet ${year}`}
        intro="The year-end summary for the CPA, lined up with IRS Schedule F. Download it and send it with the receipts by January 31."
        actions={
          <>
            <a href={`/export/cpa?year=${year}`} className="btn">Download Excel packet</a>
            <a href={`/export/receipts?year=${year}`} className="btn-secondary">Download receipts (.zip)</a>
          </>
        }
      />
      <SearchBox scope="cpa" barClass="mb-6" />
      <section className="card">
        <h2 className="mb-1">Email the packet to the CPA</h2>
        <p className="mb-3 text-sm text-stone-600">
          Attaches the Excel packet and the receipts zip.
          {d.settings.cpaEmail ? null : <> Add the CPA&apos;s email under “Your CPA” below so it&apos;s filled in for you.</>}
        </p>
        <EmailFiles
          label="Email packet to CPA"
          to={d.settings.cpaEmail}
          subject={`${BUSINESS_NAME}: ${year} tax packet`}
          body={[
            `Hi${d.settings.cpaName ? ` ${d.settings.cpaName}` : ""},`,
            ``,
            `Attached is the ${year} year-end packet for ${BUSINESS_NAME}:`,
            `- Excel packet: Schedule F summary, sales, expenses, mileage, equipment, labor and 1099s, customers, sales tax`,
            `- Receipts (zip), named to match the Excel sheets`,
            ``,
            `Total income: ${money(p.totalIncome)}`,
            `Total expenses: ${money(p.totalExpenses)}`,
            `Net farm profit before depreciation: ${money(p.netProfit)}`,
            ``,
            `Please let me know if you need anything else.`,
            ``,
            `Jonathan`,
          ].join("\n")}
          attachments={[
            { url: `/export/cpa?year=${year}`, fileName: `Abundant-Harvest-CPA-Packet-${year}.xlsx`, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            { url: `/export/receipts?year=${year}`, fileName: `Abundant-Harvest-Receipts-${year}.zip`, type: "application/zip" },
          ]}
        />
        {problems.length > 0 ? <p className="mt-2 text-[13px] text-wheat-700">Fix the items below before sending.</p> : null}
      </section>

      <SettingsPanel title="Your CPA" section="cpa">
        <SettingField name="cpaName" label="CPA name" value={d.settings.cpaName} />
        <SettingField name="cpaFirm" label="CPA firm" value={d.settings.cpaFirm} />
        <SettingField name="cpaPhone" label="CPA phone" value={d.settings.cpaPhone} />
        <SettingField name="cpaEmail" label="CPA email" value={d.settings.cpaEmail} />
      </SettingsPanel>

      {problems.length > 0 && (
        <div className="notice">
          <div className="font-semibold">Fix before sending</div>
          <ul className="mt-1 list-disc pl-5">{problems.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <Stats>
        <Stat label="Total income" value={money(p.totalIncome)} />
        <Stat label="Total expenses" value={money(p.totalExpenses)} />
        <Stat label="Net farm profit" value={money(p.netProfit)} tone={p.netProfit < 0 ? "red" : "green"} note="Before depreciation" />
      </Stats>

      <section id="schedule-f" className="overflow-x-auto rounded-2xl border border-soil-200">
        <table className="table">
          <thead><tr><th>Schedule F line</th><th>Category</th><th className="num">Year total</th></tr></thead>
          <tbody>
            <tr className="group-row"><td colSpan={3}>Income</td></tr>
            {p.incomeLines.map((l) => <tr key={l.name}><td>{l.line}</td><td>{l.name}</td><td className="num">{money(l.total)}</td></tr>)}
            {p.uncatIn ? <tr className="bg-wheat-50"><td>Needs a category</td><td></td><td className="num">{money(p.uncatIn)}</td></tr> : null}
            <tr className="font-semibold"><td colSpan={2}>Total income</td><td className="num">{money(p.totalIncome)}</td></tr>
            <tr className="group-row"><td colSpan={3}>Expenses</td></tr>
            {p.expenseLines.map((l) => <tr key={l.name}><td>{l.line}</td><td>{l.name}</td><td className="num">{money(l.total)}</td></tr>)}
            {p.uncatOut ? <tr className="bg-wheat-50"><td>Needs a category</td><td></td><td className="num">{money(p.uncatOut)}</td></tr> : null}
            <tr className="font-semibold"><td colSpan={2}>Total expenses</td><td className="num">{money(p.totalExpenses)}</td></tr>
            <tr className="font-bold"><td colSpan={2}>Net farm profit (before depreciation)</td><td className="num">{money(p.netProfit)}</td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-3">Other numbers for the CPA</h2>
        <div className="overflow-x-auto rounded-2xl border border-soil-200">
          <table className="table"><tbody>
            {p.other.map((o) => <tr key={o.label}><td>{o.label}</td><td className="num">{o.money ? money(o.value) : o.value.toLocaleString("en-US")}</td></tr>)}
            <tr><td>Workers who need a 1099-NEC</td><td className="num">{p.workers1099.length ? p.workers1099.map((w) => `${w.name} (${money(w.paid)})`).join(", ") : "None"}</td></tr>
          </tbody></table>
        </div>
        <p className="mt-2 text-[13px] text-stone-500">Business details for the CPA (EIN, GATE card, bank) come from <Link href="/settings" className="link">Settings</Link> and are included in the download.</p>
      </section>

      <section>
        <h2 className="mb-3">Document checklist</h2>
        {list.length === 0 ? (
          <form action={startChecklistForYear}><input type="hidden" name="year" value={year} /><button className="btn-secondary">Start the {year} checklist</button></form>
        ) : (
          <div className="divide-y divide-soil-100 rounded-2xl border border-soil-200">
            {list.map((i) => (
              <form key={i.id} id={`doc-${i.id}`} action={setChecklistStatus} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <input type="hidden" name="id" value={i.id} />
                <span className="text-sm">{i.item}</span>
                <span className="flex items-center gap-1.5">
                  <select key={i.status} name="status" aria-label={`Status of ${i.item}`} defaultValue={i.status ?? "Not yet"} className={`input-small ${i.status === "Included" ? "border-leaf-300! bg-leaf-50!" : ""}`}>
                    {CHECKLIST_STATUS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="btn-secondary btn-small">Save</button>
                </span>
              </form>
            ))}
          </div>
        )}
      </section>
      <HistoryBox section="cpa" />
    </div>
  );
}
