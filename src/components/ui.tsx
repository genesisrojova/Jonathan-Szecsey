import Link from "next/link";
import { deleteEntity } from "@/app/actions";

export function PageHeader({ title, intro, actions }: { title: string; intro?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
        {intro && <p className="mt-1 max-w-2xl text-sm text-stone-600">{intro}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function AddButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="btn">
      + {label}
    </Link>
  );
}

export function Stat({ label, value, tone, note }: { label: string; value: string; tone?: "red" | "green" | "amber"; note?: string }) {
  const color = tone === "red" ? "text-red-700" : tone === "green" ? "text-leaf-700" : tone === "amber" ? "text-amber-700" : "text-stone-900";
  return (
    <div className="card">
      <div className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</div>
      <div className={`mt-1 text-2xl font-bold tabular-nums ${color}`}>{value}</div>
      {note && <div className="mt-1 text-xs text-stone-500">{note}</div>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500">{children}</div>;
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
      <summary className="cursor-pointer text-sm font-medium text-red-700">Delete this {what}</summary>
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
              <tr key={r.key} className={r.tone === "red" ? "bg-red-50" : r.tone === "amber" ? "bg-amber-50" : ""}>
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
          <div key={r.key} className={`card p-3 ${r.tone === "red" ? "border-red-200 bg-red-50" : r.tone === "amber" ? "border-amber-200 bg-amber-50" : ""}`}>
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
