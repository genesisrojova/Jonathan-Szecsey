import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { AddButton, EditLink, Empty, PageHeader, ResponsiveTable } from "@/components/ui";
import { ENTITIES } from "@/lib/entities";
import { money } from "@/lib/format";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Price list" };

export default async function PricesPage() {
  const rows = await db.select().from(schema.prices).orderBy(asc(schema.prices.item));
  return (
    <div>
      <PageHeader history title="Price list" intro={ENTITIES.prices.intro} actions={<AddButton href="/new/prices" label="Add item" />} />
      <SearchBox scope="prices" barClass="mb-6" />
      {rows.length === 0 ? (
        <Empty>No items yet.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Item" }, { label: "Unit" }, { label: "Price", num: true }, { label: "Season" }, { label: "Niche?" }, { label: "Notes" }, { label: "" }]}
          rows={rows.map((p) => ({
            key: p.id,
            cells: [<span key="i" className="font-medium text-leaf-900">{p.item}</span>, p.unit ?? "", money(p.price), p.season ?? "", p.niche ?? "", p.notes ?? "", <EditLink key="e" entity="prices" id={p.id} />],
            phone: {
              href: `/edit/prices/${p.id}`,
              title: p.item,
              amount: p.price != null ? `${money(p.price)}${p.unit ? ` / ${p.unit}` : ""}` : "",
              lines: [[p.season, p.price == null ? p.unit : null].filter(Boolean).join(" · "), p.notes],
              foot: p.niche === "Yes" ? <span className="pill pill-green">Niche item</span> : null,
            },
          }))}
        />
      )}
      <HistoryBox section="prices" />
    </div>
  );
}
