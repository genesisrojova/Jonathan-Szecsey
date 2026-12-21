import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { setDeadlineStatus } from "@/app/actions";
import { AddButton, EditLink, PageHeader, ResponsiveTable } from "@/components/ui";
import { DEADLINE_STATUS } from "@/lib/constants";
import { fmtDate, todayISO } from "@/lib/format";

export const metadata = { title: "Deadlines" };

export default async function DeadlinesPage() {
  const rows = await db.select().from(schema.deadlines).orderBy(sql`${schema.deadlines.dueDate} asc nulls last`, asc(schema.deadlines.id));
  const today = todayISO();
  const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  return (
    <div>
      <PageHeader
        title="Tax & filing deadlines"
        intro="A date on a weekend or holiday moves to the next business day. The CPA confirms which ones apply. Red = due within 30 days and not done."
        actions={<AddButton href="/new/deadlines" label="Add deadline" />}
      />
      <ResponsiveTable
        head={[{ label: "Due" }, { label: "What" }, { label: "Who" }, { label: "Applies?" }, { label: "Status" }, { label: "Notes", hideOnPhone: true }, { label: "" }]}
        rows={rows.map((r) => {
          const open = r.status !== "Done" && r.status !== "Not needed";
          const urgent = open && !!r.dueDate && r.dueDate <= soon;
          return {
            key: r.id,
            tone: urgent ? "red" : undefined,
            cells: [
              r.dueDate ? <span className={urgent ? "font-semibold text-clay-700" : ""}>{fmtDate(r.dueDate)}{r.dueDate < today && open ? " (late)" : ""}</span> : "Recurring",
              r.what,
              r.who ?? "",
              r.applies ?? "",
              <form key="s" action={setDeadlineStatus} className="flex items-center gap-1.5">
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status ?? "Not started"} className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs">
                  {DEADLINE_STATUS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button className="btn-secondary btn-small">Save</button>
                {r.doneOn ? <span className="text-xs text-stone-500">{fmtDate(r.doneOn)}</span> : null}
              </form>,
              <span key="n" className="text-xs text-stone-600">{r.notes}</span>,
              <EditLink key="e" entity="deadlines" id={r.id} />,
            ],
          };
        })}
      />
    </div>
  );
}
