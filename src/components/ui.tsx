import Link from "next/link";
import { Icon } from "./Icon";
import { deleteEntity } from "@/app/actions";

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: React.ReactNode }) {
  // "Sales 2027" shows as a small "2027" above a large "Sales".
  const m = title.match(/^(.*\S)\s+(\d{4})$/);
  const main = m ? m[1] : title;
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {m ? <div className="eyebrow mb-1">{m[2]}</div> : null}
        <h1 className="text-[28px] leading-tight font-semibold sm:text-[32px]">{main}</h1>
        {intro && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">{intro}</p>}
      </div>
      {actions && <div className="no-print flex shrink-0 flex-wrap gap-2 sm:flex-nowrap">{actions}</div>}
    </div>
  );
}

/** Downloads the list on this page (same year, month and filter) as an Excel file. */
export function ExcelButton({ kind, year, month, show }: { kind: "sales" | "expenses" | "mileage"; year: number; month: number | null; show?: string }) {
  const q = new URLSearchParams({ kind, year: String(year) });
  if (month != null) q.set("month", String(month + 1));
  if (show) q.set("show", show);
  return (
    <a href={`/export/list?${q}`} className="btn-secondary" download>
      <Icon name="download" className="h-4 w-4" />
      Download Excel
    </a>
  );
}

export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="btn">
      <Icon name="plus" className="h-4 w-4" />
      {label}
    </Link>
  );
}

export function Stat({ label, value, tone, note }: { label: string; value: string; tone?: "red" | "green" | "amber"; note?: string }) {
  const color = tone === "red" ? "text-clay-700" : tone === "green" ? "text-leaf-700" : tone === "amber" ? "text-wheat-700" : "text-leaf-900";
  const bar = tone === "red" ? "bg-clay-600" : tone === "green" ? "bg-leaf-600" : tone === "amber" ? "bg-wheat-500" : "bg-soil-200";
  return (
    <div className="card relative overflow-hidden">
      <span className={`absolute inset-x-0 top-0 h-1 ${bar}`} aria-hidden="true" />
      <div className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold tabular-nums sm:text-[26px] ${color}`}>{value}</div>
      {note && <div className="mt-1 text-xs leading-relaxed text-stone-500">{note}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-soil-200 bg-white/60 p-8 text-center text-sm text-stone-500">{children}</div>;
}

export function FileLink({ id, label = "View" }: { id: number | null | undefined; label?: string }) {
  if (!id) return null;
  return (
    <a href={`/files/${id}`} target="_blank" rel="noopener" className="link">
      {label}
    </a>
  );
}

export function EditLink({ entity, id }: { entity: string; id: number }) {
  return (
    <Link href={`/edit/${entity}/${id}`} className="link">
      Edit
    </Link>
  );
}

export function DeleteButton({ entity, id, what }: { entity: string; id: number; what: string }) {
  return (
    <details className="no-print">
      <summary className="cursor-pointer text-sm font-medium text-clay-700">Delete this {what}</summary>
      <form action={deleteEntity} className="mt-2 flex items-center gap-3">
        <input type="hidden" name="__entity" value={entity} />
        <input type="hidden" name="__id" value={id} />
        <span className="text-sm text-stone-600">This can&apos;t be undone.</span>
        <button className="btn-danger">Yes, delete</button>
      </form>
    </details>
  );
}

/** A table on bigger screens; each row becomes a stacked card on phones. */
export function ResponsiveTable({
  head,
  rows,
}: {
  head: { label: string; num?: boolean; hideOnPhone?: boolean }[];
  rows: { key: string | number; cells: React.ReactNode[]; tone?: "red" | "amber" }[];
}) {
  return (
    <>
      <div className="card hidden overflow-x-auto p-0 sm:block sm:p-0">
        <table className="table">
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h.label} className={h.num ? "num" : ""}>
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.tone === "red" ? "bg-clay-50/70" : r.tone === "amber" ? "bg-wheat-50" : ""}>
                {r.cells.map((c, i) => (
                  <td key={i} className={head[i]?.num ? "num" : ""}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2 sm:hidden">
        {rows.map((r) => (
          <div key={r.key} className={`card p-3.5 ${r.tone === "red" ? "border-clay-100 bg-clay-50/70" : r.tone === "amber" ? "border-wheat-100 bg-wheat-50" : ""}`}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {r.cells.map((c, i) =>
                head[i]?.hideOnPhone || c === "" || c == null ? null : (
                  <div key={i} className="contents">
                    <dt className="text-stone-500">{head[i]?.label}</dt>
                    <dd className={head[i]?.num ? "font-semibold tabular-nums" : ""}>{c}</dd>
                  </div>
                ),
              )}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
