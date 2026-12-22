"use client";

import { ENTITIES } from "@/lib/entities";
import { FormField } from "./FormField";

export const NEW_CUSTOMER = "new";
export const CUSTOMER_PREFIX = "newCustomer__";

type Option = { id: number; name: string };

/** The customer on a sale: pick one from the list, or add a new one right here with all their details. */
export function CustomerPicker({
  options,
  value,
  onChange,
  onSave,
  saving,
  error,
  added,
}: {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
  error?: string;
  /** Name of the customer that was just added. */
  added?: string;
}) {
  const field = ENTITIES.sales.fields.find((f) => f.name === "customerId")!;
  const adding = value === NEW_CUSTOMER;
  return (
    <>
      <div>
        <label className="label" htmlFor="customerId">{field.label}</label>
        <select id="customerId" name="customerId" value={value} onChange={(e) => onChange(e.target.value)} className="input">
          <option value="">Choose…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
          <option value={NEW_CUSTOMER}>+ Add a new customer</option>
        </select>
        {added ? <p className="mt-1.5 text-[13px] text-leaf-700" role="status">{added} is saved to your customer list.</p> : <p className="hint">{field.hint}</p>}
      </div>
      {adding ? (
        <fieldset className="rounded-2xl bg-soil-50 p-4 sm:col-span-2">
          <legend className="float-left mb-3 w-full font-display text-base font-semibold text-leaf-900">New customer</legend>
          <div className="clear-both grid gap-x-4 gap-y-5 sm:grid-cols-2">
            {ENTITIES.customers.fields.map((f) => (
              <FormField key={f.name} field={f} prefix={CUSTOMER_PREFIX} value={f.defaultValue ?? ""} />
            ))}
          </div>
          {error ? <p className="mt-4 text-sm text-clay-700" role="alert">{error}</p> : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-secondary" disabled={saving} onClick={onSave}>{saving ? "Saving…" : "Save customer"}</button>
            <span className="text-[13px] text-stone-600">Only the name is needed. Saving the sale saves the customer too.</span>
          </div>
        </fieldset>
      ) : null}
    </>
  );
}
