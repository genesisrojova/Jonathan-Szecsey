"use client";

import { useEffect, useState } from "react";

export type PriceOption = { id: number; item: string; unit: string | null; price: number | null };
export type LineDraft = { priceId: number | null; item: string; unit: string; qty: string; unitPrice: string };

const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
const blank = (): LineDraft => ({ priceId: null, item: "", unit: "", qty: "", unitPrice: "" });
const num = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
};
const total = (l: LineDraft) => Math.round(num(l.qty) * num(l.unitPrice) * 100) / 100;
const filled = (l: LineDraft) => l.item.trim() || l.qty.trim() || l.unitPrice.trim();

/**
 * Item lines on a sale: pick from the price list (or type any item), enter how many,
 * and the line totals add up into the sale's Amount field.
 */
export function SaleLines({ priceList, initial }: { priceList: PriceOption[]; initial: LineDraft[] }) {
  const [lines, setLines] = useState<LineDraft[]>(initial.length ? initial : [blank()]);
  const used = lines.filter(filled);
  const sum = Math.round(used.reduce((a, l) => a + total(l), 0) * 100) / 100;

  // Keep the Amount field in step with the lines. With no lines, Amount is typed by hand.
  useEffect(() => {
    const amount = document.getElementById("amount") as HTMLInputElement | null;
    if (!amount) return;
    if (used.length) {
      amount.value = sum.toFixed(2);
      amount.readOnly = true;
          } else {
      amount.readOnly = false;
          }
  }, [sum, used.length]);

  const update = (i: number, patch: Partial<LineDraft>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  function pick(i: number, value: string) {
    if (value === "") return update(i, { priceId: null });
    const p = priceList.find((x) => String(x.id) === value);
    if (!p) return;
    update(i, { priceId: p.id, item: p.item, unit: p.unit ?? "", unitPrice: p.price != null ? p.price.toFixed(2) : "" });
  }

  return (
    <fieldset className="rounded-2xl bg-soil-50 p-4">
      <legend className="float-left mb-2 w-full font-display text-[17px] font-semibold text-leaf-900">Items</legend>
      <input type="hidden" name="__lines" value={JSON.stringify(used)} />
      <div className="clear-both space-y-4">
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-6 gap-2 border-b border-soil-200 pb-4 last:border-0 last:pb-0 sm:grid-cols-12 sm:items-end">
            <div className="col-span-6 sm:col-span-4">
              <label className="mb-1 block text-[13px] text-stone-600" htmlFor={`li-item-${i}`}>Item</label>
              {priceList.length ? (
                <select
                  aria-label="Pick from price list"
                  className="input mb-2"
                  value={l.priceId != null ? String(l.priceId) : ""}
                  onChange={(e) => pick(i, e.target.value)}
                >
                  <option value="">From price list…</option>
                  {priceList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.item}
                      {p.price != null ? ` (${usd(p.price)}${p.unit ? ` / ${p.unit}` : ""})` : ""}
                    </option>
                  ))}
                </select>
              ) : null}
              <input
                id={`li-item-${i}`}
                className="input"
                placeholder="Mixed greens"
                value={l.item}
                onChange={(e) => update(i, { item: e.target.value, priceId: null })}
              />
            </div>
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 block text-[13px] text-stone-600" htmlFor={`li-qty-${i}`}>How many</label>
              <input id={`li-qty-${i}`} className="input" inputMode="decimal" placeholder="6" value={l.qty} onChange={(e) => update(i, { qty: e.target.value })} />
            </div>
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 block text-[13px] text-stone-600" htmlFor={`li-unit-${i}`}>Unit</label>
              <input id={`li-unit-${i}`} className="input" placeholder="lb" value={l.unit} onChange={(e) => update(i, { unit: e.target.value })} />
            </div>
            <div className="col-span-2 sm:col-span-2">
              <label className="mb-1 block text-[13px] text-stone-600" htmlFor={`li-price-${i}`}>Price each ($)</label>
              <input id={`li-price-${i}`} className="input" inputMode="decimal" placeholder="8.00" value={l.unitPrice} onChange={(e) => update(i, { unitPrice: e.target.value })} />
            </div>
            <div className="col-span-6 flex items-center justify-between gap-2 sm:col-span-2 sm:flex-col sm:items-end">
              <span className="text-sm font-semibold tabular-nums">{filled(l) ? usd(total(l)) : ""}</span>
              {lines.length > 1 ? (
                <button type="button" className="min-h-9 text-sm text-clay-700 underline underline-offset-2" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" className="btn-secondary btn-small" onClick={() => setLines((ls) => [...ls, blank()])}>
          + Add item
        </button>
        {used.length ? <span className="text-sm font-semibold tabular-nums">Total {usd(sum)}</span> : <span className="hint">Optional. Skip it and type the amount below.</span>}
      </div>
    </fieldset>
  );
}
