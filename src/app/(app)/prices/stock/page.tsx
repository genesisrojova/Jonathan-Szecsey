import { AddButton, Empty, PageHeader } from "@/components/ui";
import { StockForm } from "@/components/StockForm";
import { itemsWithStock, stockLabel } from "@/lib/stock";
import { withUnit } from "@/lib/stock-units";

export const metadata = { title: "Update stock" };

export default async function StockPage() {
  const items = await itemsWithStock();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Update stock" intro="After that, every sale you record takes its items off by itself." back={{ href: "/prices", label: "Prices & inventory" }} />
      {items.length ? (
        <StockForm
          rows={items.map((p) => {
            const { text, tone } = stockLabel(p.stock, p.unit);
            return { id: p.id, item: p.item, unit: p.unit, label: text, tone, lowAt: p.lowAt ? `Alert at ${withUnit(p.lowAt, p.unit)}` : "Alert when none are left" };
          })}
        />
      ) : (
        <>
          <Empty>Add the items you sell first.</Empty>
          <div className="mt-4 flex justify-center"><AddButton href="/new/prices" label="Add item" /></div>
        </>
      )}
    </div>
  );
}
