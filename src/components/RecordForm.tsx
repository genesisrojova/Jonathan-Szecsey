"use client";

import { startTransition, useActionState } from "react";
import Link from "next/link";
import { saveEntity, type FormState } from "@/app/actions";
import { ENTITIES, type EntityKey } from "@/lib/entities";
import { FileInput } from "./FileInput";
import { SaleLines, type PriceOption, type LineDraft } from "./SaleLines";

type Option = { id: number; name: string };

function Submit({ label, pending }: { label: string; pending: boolean }) {
  return (
    <button className="btn flex-[2] sm:flex-none" disabled={pending}>
      {pending ? "Saving…" : label}
    </button>
  );
}

export function RecordForm({
  entity,
  record,
  refs,
  today,
  back,
  defaults,
  priceList,
  lines,
}: {
  entity: EntityKey;
  record?: Record<string, unknown> | null;
  refs: { customers: Option[]; workers: Option[] };
  today: string;
  back?: string;
  /** Starting values for a new entry, such as the next invoice number. */
  defaults?: Record<string, string>;
  /** Sales only: the price list and the sale's saved item lines. */
  priceList?: PriceOption[];
  lines?: LineDraft[];
}) {
  const def = ENTITIES[entity];
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntity, undefined);
  const id = record?.id as number | undefined;
  const kindField = def.fields.find((f) => f.name === "kind" && f.virtual);
  const isCredit = !!kindField && typeof record?.amount === "number" && (record.amount as number) < 0;

  return (
    <form
      data-record-form
      className="space-y-6"
      onSubmit={(e) => {
        // Submit by hand so the form keeps what was typed if the server sends back an error.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="__entity" value={entity} />
      {id ? <input type="hidden" name="__id" value={id} /> : null}
      {back ? <input type="hidden" name="__back" value={back} /> : null}

      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        {def.fields.map((f) => {
          let raw = record?.[f.name];
          if (f.virtual && f.name === "kind") raw = record ? (isCredit ? f.options![1] : f.options![0]) : undefined;
          if (kindField && (f.name === "amount" || f.name === "salesTax") && typeof raw === "number") raw = Math.abs(raw);
          const value = raw == null ? (record ? "" : f.defaultToday ? today : (defaults?.[f.name] ?? f.defaultValue ?? "")) : String(raw);
          const wide = f.type === "textarea" || f.type === "file";
          const common = { id: f.name, name: f.name, required: f.required, defaultValue: value };
          let control: React.ReactNode;
          if (f.type === "file") {
            return (
              <div key={f.name} className="sm:col-span-2">
                <FileInput name={f.name} label={f.label} existingId={(raw as number | null) ?? null} />
              </div>
            );
          } else if (f.type === "textarea") {
            control = <textarea {...common} rows={2} className="input" placeholder={f.placeholder} />;
          } else if (f.type === "select") {
            control = (
              <select {...common} className="input">
                <option value="">Choose…</option>
                {f.options!.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
                {/* Keep an older free-text value (from before this became a list) instead of dropping it. */}
                {value && !f.options!.includes(value) ? <option value={value}>{value}</option> : null}
              </select>
            );
          } else if (f.type === "ref") {
            const opts = f.ref === "customers" ? refs.customers : refs.workers;
            control = (
              <select {...common} className="input">
                <option value="">{opts.length ? "Choose…" : "None added yet"}</option>
                {opts.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            );
          } else {
            const type = f.type === "date" ? "date" : f.type === "money" || f.type === "number" ? "number" : "text";
            control = (
              <input
                {...common}
                type={type}
                inputMode={f.type === "money" || f.type === "number" ? "decimal" : undefined}
                step={f.type === "money" ? "0.01" : f.type === "number" ? "0.1" : undefined}
                min={f.type === "money" || f.type === "number" ? 0 : undefined}
                placeholder={f.placeholder}
                className="input"
              />
            );
          }
          const field = (
            <div key={f.name} className={wide ? "sm:col-span-2" : ""}>
              <label className="label" htmlFor={f.name}>
                {f.label}
                {f.required ? <span className="text-clay-700"> *</span> : null}
              </label>
              {control}
              {f.hint ? <p className="hint">{f.hint}</p> : null}
            </div>
          );
          if (entity === "sales" && f.name === "description" && priceList) {
            return [
              <div key="__lines" className="sm:col-span-2">
                <SaleLines priceList={priceList} initial={lines ?? []} />
              </div>,
              field,
            ];
          }
          return field;
        })}
      </div>

      {state?.error ? <p className="rounded-xl bg-clay-50 px-4 py-3 text-sm text-clay-700" role="alert">{state.error}</p> : null}

      <div className="no-print sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-soil-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:px-0 sm:pt-5">
        <Link href={back ?? def.listPath} className="btn-secondary flex-1 sm:flex-none">Cancel</Link>
        <Submit pending={pending} label={id ? "Save changes" : `Save ${def.singular}`} />
      </div>
    </form>
  );
}
