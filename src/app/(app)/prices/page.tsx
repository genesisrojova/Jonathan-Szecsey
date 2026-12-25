import Link from "next/link";
import { AddButton, EditLink, Empty, PageHeader, ResponsiveTable } from "@/components/ui";
import { ENTITIES } from "@/lib/entities";
import { money } from "@/lib/format";
import { itemsWithStock, stockLabel, stockStory } from "@/lib/stock";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Prices & inventory" };

export default async function PricesPage() {
  const rows = await itemsWithStock();
  return (
    <div>
      <PageHeader
        title={ENTITIES.prices.title}
        intro={ENTITIES.prices.intro}
        actions={<>{rows.length ? <Link href="/prices/stock" className="btn-secondary">Update stock</Link> : null}<AddButton href="/new/prices" label="Add item" /></>}
      />
      <SearchBox scope="prices" barClass="mb-6" />
      {rows.length === 0 ? (
        <Empty>No items yet. Add what you sell, with its price and how many you have.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Item" }, { label: "Price", num: true }, { label: "Stock" }, { label: "Season" }, { label: "Niche?" }, { label: "Notes" }, { label: "" }]}
          rows={rows.map((p) => {
            const { text, tone } = stockLabel(p.stock, p.unit);
            const story = stockStory(p.stock, p.unit);
            const pill = <span className={`pill pill-${tone}`}>{text}</span>;
            const price = p.price != null ? `${money(p.price)}${p.unit ? ` / ${p.unit}` : ""}` : "";
            return {
              key: p.id,
              cells: [
                <span key="i" className="font-medium text-leaf-900">{p.item}</span>,
                price || (p.unit ?? ""),
                <span key="s" className="block min-w-44">{pill}{story ? <span className="mt-1 block text-[13px] text-stone-500">{story}</span> : null}</span>,
                <span key="z" className="whitespace-nowrap">{p.season}</span>,
                p.niche ?? "",
                p.notes ?? "",
                <EditLink key="e" entity="prices" id={p.id} />,
              ],
              phone: {
                href: `/edit/prices/${p.id}`,
                title: p.item,
                amount: price,
                lines: [[p.season, p.price == null ? p.unit : null].filter(Boolean).join(" · "), story, p.notes],
                foot: <>{pill}{p.niche === "Yes" ? <span className="pill pill-grey">Niche item</span> : null}</>,
              },
            };
          })}
        />
      )}
      <HistoryBox section="prices" />
    </div>
  );
}
