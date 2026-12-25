import { money } from "@/lib/format";
import { itemsWithStock, stockLabel } from "@/lib/stock";
import type { PriceOption } from "./SaleLines";

/** The items for the sale form. For a saved sale, what is left counts as if that sale hadn't taken anything yet. */
export async function priceOptions(sale?: { id: number; createdAt: Date }): Promise<PriceOption[]> {
  return (await itemsWithStock(sale?.id)).map((p) => ({
    id: p.id, item: p.item, unit: p.unit, price: p.price, left: p.stock.left,
    countedOn: p.stock.counted?.on ?? null,
    beforeCount: !!sale && !!p.stock.counted && sale.createdAt < p.stock.counted.at,
  }));
}

export async function PriceHelper() {
  const items = await itemsWithStock();
  if (!items.length) return null;
  return (
    <details className="card mt-6">
      <summary className="font-display text-base font-semibold text-leaf-900">Prices &amp; inventory</summary>
      <ul className="mt-3 divide-y divide-soil-100 text-sm">
        {items.map((p) => (
          <li key={p.id} className="flex justify-between gap-3 py-2.5">
            <span>{p.item}<span className="text-stone-500">{[p.season, p.stock.counted ? stockLabel(p.stock, p.unit).text : null].filter(Boolean).map((t) => ` · ${t}`).join("")}</span></span>
            <span className="tabular-nums">{p.price != null ? `${money(p.price)} / ${p.unit ?? "unit"}` : "Ask"}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
