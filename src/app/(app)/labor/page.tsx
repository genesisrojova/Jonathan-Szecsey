import { AddButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Stat, Stats } from "@/components/ui";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SettingField } from "@/components/SettingField";
import { ENTITIES } from "@/lib/entities";
import { getYear, loadYear, workerTotals } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Labor" };

export default async function LaborPage() {
  const d = await loadYear(await getYear());
  const workers = workerTotals(d);
  const total = d.labor.reduce((a, l) => a + l.amount, 0);
  const need = workers.filter((w) => w.needs1099);
  return (
    <div>
      <PageHeader
        history
        title={`Paid help ${d.year}`}
        intro={`${ENTITIES.labor.intro} ${ENTITIES.workers.intro} Anyone paid ${money(d.settings.threshold1099)} or more in the year needs a 1099-NEC by January 31.`}
        actions={
          <>
            <AddButton href="/new/labor" label="Add payment" />
            <Link href="/new/workers" className="btn-secondary">Add worker</Link>
          </>
        }
      />
      <SearchBox scope="labor" barClass="mb-6" />
      <div className="space-y-8">
        <Stats>
          <Stat label="Paid this year" value={money(total)} />
          <Stat label="Need a 1099" value={String(need.length)} tone={need.length ? "amber" : undefined} note={`Threshold ${money(d.settings.threshold1099)}. CPA to confirm.`} />
        </Stats>

        <section>
          <h2 className="mb-3">Workers</h2>
          {workers.length === 0 ? (
            <Empty>Add each person you pay once, then log payments.</Empty>
          ) : (
            <ResponsiveTable
              head={[{ label: "Worker" }, { label: "Contact" }, { label: "W-9 on file?" }, { label: "Paid this year", num: true }, { label: "1099 needed?" }, { label: "" }]}
              rows={workers.map((w) => ({
                key: w.id,
                tone: w.needs1099 && w.w9OnFile !== "Yes" ? "red" : undefined,
                cells: [
                  <span key="n" className="font-medium text-leaf-900">{w.name}</span>,
                  w.contact ?? "",
                  w.w9OnFile === "Yes" ? <span className="pill pill-green">Yes {w.fileId ? <FileLink id={w.fileId} label="view" /> : null}</span> : <span className="pill pill-amber">{w.w9OnFile ?? "Not yet"}</span>,
                  money(w.paid),
                  w.needs1099 ? <span className="pill pill-red">Yes, by Jan 31</span> : "No",
                  <EditLink key="e" entity="workers" id={w.id} />,
                ],
                phone: {
                  href: `/edit/workers/${w.id}`,
                  title: w.name,
                  amount: money(w.paid),
                  lines: [w.contact],
                  foot: (
                    <>
                      {w.w9OnFile === "Yes" ? <span className="pill pill-green">W-9 on file {w.fileId ? <FileLink id={w.fileId} label="view" /> : null}</span> : <span className="pill pill-amber">W-9: {w.w9OnFile ?? "Not yet"}</span>}
                      {w.needs1099 ? <span className="pill pill-red">1099 by Jan 31</span> : <span className="pill pill-grey">No 1099 needed</span>}
                    </>
                  ),
                },
              }))}
            />
          )}
        </section>

        <section>
          <h2 className="mb-3">Payments</h2>
          {d.labor.length === 0 ? (
            <Empty>No payments logged for this year.</Empty>
          ) : (
            <ResponsiveTable
              head={[{ label: "Date" }, { label: "Worker" }, { label: "Work done" }, { label: "Amount", num: true }, { label: "Paid with" }, { label: "" }]}
              rows={d.labor.map((l) => ({
                key: l.id,
                cells: [fmtDate(l.date), (l.workerId && d.workerById.get(l.workerId)?.name) || "", l.description ?? "", money(l.amount), l.paidWith ?? "", <EditLink key="e" entity="labor" id={l.id} />],
                phone: {
                  href: `/edit/labor/${l.id}`,
                  date: l.date,
                  title: (l.workerId && d.workerById.get(l.workerId)?.name) || "Payment",
                  amount: money(l.amount),
                  lines: [l.description, l.paidWith],
                },
              }))}
            />
          )}
        </section>

        <SettingsPanel title="1099 threshold" section="labor">
          <SettingField name="threshold1099" label="1099 threshold per worker ($)" value={d.settings.threshold1099} type="number" hint="Anyone paid this much or more in a year needs a 1099. $2,000 for payments from 2026 on. CPA to confirm." />
        </SettingsPanel>
      </div>
      <HistoryBox section="labor" />
    </div>
  );
}
