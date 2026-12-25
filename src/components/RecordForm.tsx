"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import Link from "next/link";
import { saveCustomerFromSale, saveEntity, type FormState } from "@/app/actions";
import { ENTITIES, type EntityKey, type Field } from "@/lib/entities";
import type { CustomerRecord } from "@/lib/records";
import { CUSTOMER_PREFIX, CustomerPicker, NEW_CUSTOMER } from "./CustomerPicker";
import { FormField } from "./FormField";
import { SaleLines, type PriceOption, type LineDraft } from "./SaleLines";

type Option = { id: number; name: string };

export function RecordForm({
  entity,
  record,
  refs,
  today,
  back,
  defaults,
  priceList,
  customers: customerList = [],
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
  customers?: CustomerRecord[];
  lines?: LineDraft[];
}) {
  const def = ENTITIES[entity];
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntity, undefined);
  const id = record?.id as number | undefined;
  const kindField = def.fields.find((f) => f.name === "kind" && f.virtual);

  // The customer on a sale, and the details added or changed inside the form.
  const [customerId, setCustomerId] = useState(record?.customerId == null ? "" : String(record.customerId));
  const [savedCustomers, setSavedCustomers] = useState<CustomerRecord[]>([]);
  const [justSaved, setJustSaved] = useState(false);
  const [customerEdited, setCustomerEdited] = useState(false);
  const [customerError, setCustomerError] = useState<string>();
  const [savingCustomer, setSavingCustomer] = useState(false);
  const customers = [...customerList.filter((c) => !savedCustomers.some((s) => s.id === c.id)), ...savedCustomers].sort((a, b) => a.name.localeCompare(b.name));

  /** Saves the customer details and keeps them picked on the sale. Returns their id, or null if something needs fixing. */
  async function saveCustomer() {
    const data = new FormData();
    for (const [k, v] of new FormData(form.current!)) if (k.startsWith(CUSTOMER_PREFIX)) data.append(k.slice(CUSTOMER_PREFIX.length), v);
    setSavingCustomer(true);
    setCustomerError(undefined);
    try {
      const result = await saveCustomerFromSale(customerId === NEW_CUSTOMER ? null : Number(customerId), data);
      if ("error" in result) {
        setCustomerError(result.error);
        return null;
      }
      setSavedCustomers((list) => [...list.filter((c) => c.id !== result.id), result]);
      setCustomerEdited(false);
      setJustSaved(true);
      setCustomerId(String(result.id));
      return result.id;
    } catch {
      setCustomerError("The customer couldn't be saved. Check your connection and try again.");
      return null;
    } finally {
      setSavingCustomer(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    // Submit by hand so the form keeps what was typed if the server sends back an error.
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (customerId === NEW_CUSTOMER || customerEdited) {
      const savedId = await saveCustomer();
      if (savedId == null) return;
      data.set("customerId", String(savedId));
    }
    for (const k of [...data.keys()]) if (k.startsWith(CUSTOMER_PREFIX)) data.delete(k);
    startTransition(() => action(data));
  }

  /** What a field shows when the form opens. */
  function startValue(f: Field) {
    let raw = record?.[f.name];
    if (f === kindField && record) raw = f.options![(record.amount as number) < 0 ? 1 : record.kindName ? 2 : 0];
    if (kindField && (f.name === "amount" || f.name === "salesTax") && typeof raw === "number") raw = Math.abs(raw);
    if (raw != null) return String(raw);
    return record ? "" : f.defaultToday ? today : (defaults?.[f.name] ?? f.defaultValue ?? "");
  }

  const busy = pending || savingCustomer;
  return (
    <form ref={form} data-record-form className="space-y-6" onSubmit={submit}>
      <input type="hidden" name="__entity" value={entity} />
      {id ? <input type="hidden" name="__id" value={id} /> : null}
      {entity === "prices" ? <input type="hidden" name="stock__was" value={record?.stock == null ? "" : String(record.stock)} /> : null}
      {back ? <input type="hidden" name="__back" value={back} /> : null}

      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        {def.fields.map((f) => {
          if (f.type === "ref" && f.ref === "customers") {
            return (
              <CustomerPicker
                key={f.name}
                customers={customers}
                value={customerId}
                onChange={(v) => {
                  setCustomerId(v);
                  setCustomerError(undefined);
                  setCustomerEdited(false);
                  setJustSaved(false);
                }}
                edited={customerEdited}
                onEdit={setCustomerEdited}
                onSave={saveCustomer}
                saving={savingCustomer}
                error={customerError}
                justSaved={justSaved}
              />
            );
          }
          if (f.type === "ref") {
            return (
              <div key={f.name}>
                <label className="label" htmlFor={f.name}>
                  {f.label}
                  {f.required ? <span className="text-clay-700"> *</span> : null}
                </label>
                <select id={f.name} name={f.name} required={f.required} defaultValue={startValue(f)} className="input">
                  <option value="">{refs.workers.length ? "Choose…" : "None added yet"}</option>
                  {refs.workers.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
                {f.hint ? <p className="hint">{f.hint}</p> : null}
              </div>
            );
          }
          const field = <FormField key={f.name} field={f} value={startValue(f)} otherName={f.other?.column ? ((record?.[f.other.column] as string | null) ?? "") : undefined} />;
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

      <div className="no-print sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-soil-200 bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:px-0 sm:pt-5">
        <Link href={back ?? def.listPath} className="btn-secondary flex-1 sm:flex-none">Cancel</Link>
        <button className="btn flex-[2] sm:flex-none" disabled={busy}>{busy ? "Saving…" : id ? "Save changes" : `Save ${def.singular}`}</button>
      </div>
    </form>
  );
}
