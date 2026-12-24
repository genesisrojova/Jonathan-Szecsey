import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { setDeadlineStatus } from "@/app/actions";
import { AddButton, EditLink, PageHeader, ResponsiveTable } from "@/components/ui";
import { DEADLINE_STATUS } from "@/lib/constants";
import { fmtDate, todayISO } from "@/lib/format";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Deadlines" };

export default async function DeadlinesPage() {
  const rows = await db.select().from(schema.deadlines).orderBy(sql`${schema.deadlines.dueDate} asc nulls last`, asc(schema.deadlines.id));
  const today = todayISO();
  const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  return (
    <div>
      <PageHeader
        history
        title="Tax & filing deadlines"
        intro="A date on a weekend or holiday moves to the next business day. The CPA confirms which ones apply. Red = due within 30 days and not done."
        actions={<AddButton href="/new/deadlines" label="Add deadline" />}
      />
      <SearchBox scope="deadlines" barClass="mb-6" />
      <ResponsiveTable
        head={[{ label: "Due" }, { label: "What" }, { label: "Who" }, { label: "Applies?" }, { label: "Status" }, { label: "Notes" }, { label: "" }]}
        rows={rows.map((r) => {
          const open = r.status !== "Done" && r.status !== "Not needed";
          const urgent = open && !!r.dueDate && r.dueDate <= soon;
          const late = open && !!r.dueDate && r.dueDate < today;
          const statusForm = (
            <form action={setDeadlineStatus} className="flex items-center gap-1.5">
              <input type="hidden" name="id" value={r.id} />
              <select key={r.status} name="status" aria-label={`Status of ${r.what}`} defaultValue={r.status ?? "Not started"} className="input-small">
                {DEADLINE_STATUS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button className="btn-secondary btn-small">Save</button>
              {r.doneOn ? <span className="text-[13px] text-stone-500">{fmtDate(r.doneOn)}</span> : null}
            </form>
          );
          return {
            key: r.id,
            tone: urgent ? "red" : undefined,
            cells: [
              r.dueDate ? <span className={urgent ? "font-semibold text-clay-700" : ""}>{fmtDate(r.dueDate)}{late ? " (late)" : ""}</span> : "Recurring",
              <span key="w" className="block min-w-52 font-medium text-leaf-900">{r.what}</span>,
              r.who ?? "",
              r.applies ?? "",
              statusForm,
              <span key="n" className="block min-w-44 text-[13px] text-stone-600">{r.notes}</span>,
              <EditLink key="e" entity="deadlines" id={r.id} />,
            ],
            phone: {
              href: `/edit/deadlines/${r.id}`,
              date: r.dueDate,
              title: r.what,
              lines: [
                <span key="d" className={urgent ? "font-medium text-clay-700" : ""}>{r.dueDate ? `Due ${fmtDate(r.dueDate)}${late ? " (late)" : ""}` : "Recurring"}</span>,
                [r.who, r.applies ? `Applies: ${r.applies}` : null].filter(Boolean).join(" · "),
              ],
              foot: statusForm,
            },
          };
        })}
      />
      <HistoryBox section="deadlines" />
    </div>
  );
}
