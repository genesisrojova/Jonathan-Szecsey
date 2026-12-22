import Link from "next/link";
import { Art, type ArtName } from "./Art";
import { Icon } from "./Icon";
import { deleteEntity } from "@/app/actions";
import { MONTHS } from "@/lib/constants";

export function PageHeader({ title, intro, actions, art, back }: { title: string; intro?: string; actions?: React.ReactNode; art?: ArtName; back?: { href: string; label: string } }) {
  // "Sales 2027" shows the year in a quieter color.
  const m = title.match(/^(.*\S)\s+(\d{4})$/);
  return (
    <div className="mb-6 sm:mb-8">
      {back ? (
        <Link href={back.href} className="no-print -ml-1 mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-stone-600 hover:text-leaf-900">
          <Icon name="back" className="h-3.5 w-3.5" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center justify-between gap-4 md:justify-start md:gap-6">
          {art ? <Art name={art} eager className="order-last h-20 w-20 self-start md:order-first md:h-24 md:w-24 md:self-center" /> : null}
          <div className="min-w-0">
            <h1>
              {m ? m[1] : title}
              {m ? <span className="text-stone-400"> {m[2]}</span> : null}
            </h1>
            {intro && <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-pretty text-stone-600">{intro}</p>}
          </div>
        </div>
        {actions && <div className="no-print flex shrink-0 flex-wrap gap-2 max-md:[&>*]:flex-1 md:flex-nowrap">{actions}</div>}
      </div>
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

/** A dollar amount with the cents set smaller. */
export function Money({ value, className = "" }: { value: string; className?: string }) {
  const m = value.match(/^(.*)(\.\d\d)$/);
  return (
    <span className={`font-display tabular-nums ${className}`}>
      {m ? m[1] : value}
      {m ? <span className="text-[0.62em] opacity-70">{m[2]}</span> : null}
    </span>
  );
}

/** One ruled strip holding a page's key figures. */
export function Stats({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-soil-200 bg-soil-200 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
      {children}
    </div>
  );
}

const TONE_DOT = { red: "bg-clay-600", green: "bg-leaf-600", amber: "bg-wheat-500", grey: "bg-soil-300" };

export function Stat({ label, value, tone, note }: { label: string; value: string; tone?: "red" | "green" | "amber"; note?: string }) {
  return (
    <div className="bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2 text-sm text-stone-600">
        {tone ? <span className={`h-2 w-2 rounded-full ${TONE_DOT[tone]}`} aria-hidden="true" /> : null}
        {label}
      </div>
      <div className={`mt-1 text-[26px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px] ${tone === "red" ? "text-clay-700" : "text-leaf-900"}`}>
        <Money value={value} />
      </div>
      {note && <div className="mt-1 text-[13px] leading-snug text-stone-500">{note}</div>}
    </div>
  );
}

export function Empty({ children, art = "greens" }: { children: React.ReactNode; art?: ArtName }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-soil-50 px-6 py-12 text-center">
      <Art name={art} className="h-28 w-28" />
      <p className="mt-4 max-w-[36ch] text-[15px] leading-relaxed text-pretty text-stone-600">{children}</p>
    </div>
  );
}

/** Links that switch between views of the same list. */
export function Segments({ items }: { items: { href: string; label: string; on: boolean }[] }) {
  return (
    <div className="no-print flex shrink-0 rounded-xl bg-soil-50 p-1">
      {items.map((s) => (
        <Link
          key={s.label}
          href={s.href}
          aria-current={s.on ? "true" : undefined}
          className={`inline-flex min-h-10 flex-1 items-center justify-center rounded-lg px-4 text-sm lg:min-h-8 font-medium whitespace-nowrap ${s.on ? "bg-white text-leaf-900 shadow-[0_1px_3px_rgb(30_42_31/0.14)]" : "text-stone-600 hover:text-leaf-900"}`}
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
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
      <summary className="inline-flex min-h-11 items-center text-sm font-medium text-clay-700">Delete this {what}</summary>
      <form action={deleteEntity} className="mt-2 flex flex-wrap items-center gap-3 rounded-xl bg-clay-50 p-4">
        <input type="hidden" name="__entity" value={entity} />
        <input type="hidden" name="__id" value={id} />
        <span className="flex-1 text-sm text-clay-700">This can&apos;t be undone.</span>
        <button className="btn-danger">Yes, delete</button>
      </form>
    </details>
  );
}

/** A small calendar leaf: day over month. */
export function DateLeaf({ date, tone }: { date: string | null; tone?: "red" }) {
  const [, m, d] = (date ?? "").split("-").map(Number);
  return (
    <span className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${tone === "red" ? "bg-clay-100/70 text-clay-700" : "bg-soil-50 text-leaf-900"}`}>
      {date ? (
        <>
          <span className="font-display text-lg leading-none font-semibold tabular-nums">{d}</span>
          <span className="mt-1 text-xs leading-none opacity-75">{MONTHS[m - 1]}</span>
        </>
      ) : (
        <Icon name="deadlines" className="h-5 w-5" />
      )}
    </span>
  );
}

export type PhoneRow = {
  href: string;
  title: React.ReactNode;
  /** Shows a calendar leaf on the left. Pass null for "no date". */
  date?: string | null;
  amount?: React.ReactNode;
  lines?: React.ReactNode[];
  /** Status chips and buttons under the text. */
  foot?: React.ReactNode;
};

/** A table on bigger screens; on phones, a list where tapping a row opens it. */
export function ResponsiveTable({
  head,
  rows,
}: {
  head: { label: string; num?: boolean }[];
  rows: { key: string | number; cells: React.ReactNode[]; tone?: "red" | "amber"; phone: PhoneRow }[];
}) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-soil-200 md:block">
        <table className="table">
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h.label} className={h.num ? "num" : ""}>
                  {h.label || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={r.tone === "red" ? "bg-clay-50/60" : r.tone === "amber" ? "bg-wheat-50" : ""}>
                {r.cells.map((c, i) => (
                  <td key={i} className={head[i]?.num ? "num font-medium text-leaf-900" : ""}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="-mx-4 divide-y divide-soil-100 border-y border-soil-100 sm:-mx-8 md:hidden">
        {rows.map((r) => {
          const p = r.phone;
          const lines = (p.lines ?? []).filter((l) => l != null && l !== "");
          return (
            <li key={r.key} className={`relative flex gap-3.5 px-4 py-4 sm:px-8 ${r.tone === "red" ? "bg-clay-50/70" : "active:bg-soil-50"}`}>
              {p.date !== undefined ? <DateLeaf date={p.date} tone={r.tone === "red" ? "red" : undefined} /> : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  {/* The link covers the whole row; buttons in the foot sit above it. */}
                  <Link href={p.href} className="min-w-0 text-base leading-snug font-semibold text-leaf-900 after:absolute after:inset-0">{p.title}</Link>
                  {p.amount != null ? <span className="shrink-0 text-base font-semibold text-leaf-900 tabular-nums">{p.amount}</span> : null}
                </div>
                {lines.map((l, i) => <div key={i} className="mt-0.5 text-sm leading-snug text-stone-600">{l}</div>)}
                {p.foot ? <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm [&_a]:relative [&_a]:z-10 [&_form]:relative [&_form]:z-10">{p.foot}</div> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
