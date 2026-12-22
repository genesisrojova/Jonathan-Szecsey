import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { money } from "@/lib/format";

export async function priceOptions() {
  const items = await db.select().from(schema.prices).orderBy(asc(schema.prices.item));
  return items.map((p) => ({ id: p.id, item: p.item, unit: p.unit, price: p.price }));
}

export async function PriceHelper() {
  const items = await db.select().from(schema.prices).orderBy(asc(schema.prices.item));
  if (!items.length) return null;
  return (
    <details className="card mt-6">
      <summary className="font-display text-[17px] font-semibold text-leaf-900">Price list</summary>
      <ul className="mt-3 divide-y divide-soil-100 text-sm">
        {items.map((p) => (
          <li key={p.id} className="flex justify-between py-2.5">
            <span>{p.item}{p.season ? <span className="text-stone-500"> · {p.season}</span> : null}</span>
            <span className="tabular-nums">{p.price != null ? `${money(p.price)} / ${p.unit ?? "unit"}` : "Ask"}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
