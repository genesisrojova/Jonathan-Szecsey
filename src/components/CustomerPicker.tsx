"use client";

import { useState } from "react";
import { ENTITIES } from "@/lib/entities";
import type { CustomerRecord } from "@/lib/records";
import { FormField } from "./FormField";

export const NEW_CUSTOMER = "new";
export const CUSTOMER_PREFIX = "newCustomer__";

/**
 * The customer on a sale: pick one from the list, or add a new one right here. Either way all the
 * details from the Customers page can be filled in without leaving the sale.
 */
export function CustomerPicker({
  customers,
  value,
  onChange,
  edited,
  onEdit,
  onSave,
  saving,
  error,
  justSaved,
}: {
  customers: CustomerRecord[];
  value: string;
  onChange: (value: string) => void;
  /** The details below have changes that are not saved yet. */
  edited: boolean;
  onEdit: (edited: boolean) => void;
  onSave: () => void;
  saving: boolean;
  error?: string;
  /** The picked customer was just added or changed here. */
  justSaved: boolean;
}) {
  const field = ENTITIES.sales.fields.find((f) => f.name === "customerId")!;
  const adding = value === NEW_CUSTOMER;
  const picked = customers.find((c) => String(c.id) === value);
  const [open, setOpen] = useState(false);
  const known = picked ? [picked.contact, picked.billingEmail ?? picked.phoneEmail, picked.terms, picked.deliveryDay].filter(Boolean).join(" · ") : "";
  return (
    <>
      <div>
        <label className="label" htmlFor="customerId">{field.label}</label>
        <select
          id="customerId"
          name="customerId"
          value={value}
          onChange={(e) => {
            // Details stay open after adding a customer, and closed when picking someone from the list.
            setOpen(e.target.value === NEW_CUSTOMER);
            onChange(e.target.value);
          }}
          className="input"
        >
          <option value="">Choose…</option>
          <option value={NEW_CUSTOMER}>+ Add a new customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {picked ? (
          <div className="mt-1.5 text-[13px]">
            {justSaved ? <p className="text-leaf-700" role="status">{picked.name} is saved to your customer list.</p> : <p className="text-stone-600">{known || "Only the name is saved so far."}</p>}
            {edited ? null : (
              <button type="button" className="link min-h-11 sm:min-h-8" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? "Hide customer details" : "See or change customer details"}
              </button>
            )}
          </div>
        ) : (
          <p className="hint">{field.hint}</p>
        )}
      </div>
      {adding || (picked && open) ? (
        // The key starts the fields over when another customer is picked or the details are saved.
        <fieldset key={picked ? `${picked.id}-${+new Date(picked.updatedAt)}` : NEW_CUSTOMER} className="rounded-2xl bg-soil-50 p-4 sm:col-span-2" onChange={() => onEdit(true)}>
          <legend className="float-left mb-3 w-full font-display text-base font-semibold text-leaf-900">{picked ? "Customer details" : "New customer"}</legend>
          <div className="clear-both grid gap-x-4 gap-y-5 sm:grid-cols-2">
            {ENTITIES.customers.fields.map((f) => (
              <FormField key={f.name} field={f} prefix={CUSTOMER_PREFIX} value={picked ? String(picked[f.name as keyof CustomerRecord] ?? "") : (f.defaultValue ?? "")} />
            ))}
          </div>
          {error ? <p className="mt-4 text-sm text-clay-700" role="alert">{error}</p> : null}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-secondary" disabled={saving || (!!picked && !edited)} onClick={onSave}>{saving ? "Saving…" : "Save customer"}</button>
            <span className="text-[13px] text-stone-600">Only the name is needed. Saving the sale saves the customer too.</span>
          </div>
        </fieldset>
      ) : null}
    </>
  );
}
