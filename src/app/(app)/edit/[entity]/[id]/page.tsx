import { notFound } from "next/navigation";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { getRecord, getSaleLines, refOptions, allCustomers } from "@/lib/records";
import { RecordForm } from "@/components/RecordForm";
import { DeleteButton, PageHeader } from "@/components/ui";
import { InvoiceCard } from "@/components/InvoiceCard";
import { itemStock, stockLabel, stockStory } from "@/lib/stock";
import { todayISO } from "@/lib/format";
import { PriceHelper, priceOptions } from "@/components/PriceHelper";

export default async function EditPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  if (!isEntityKey(entity)) notFound();
  const n = Number(id);
  if (!Number.isInteger(n)) notFound();
  const def = ENTITIES[entity];
  const sales = entity === "sales";
  const found = await getRecord(entity, n);
  if (!found) notFound();
  const [stock, refs, priceList, saved, customers] = await Promise.all([
    entity === "prices" ? itemStock(n) : undefined,
    refOptions(),
    sales ? priceOptions({ id: n, createdAt: found.createdAt as Date }) : undefined,
    sales ? getSaleLines(n) : [],
    sales ? allCustomers() : undefined,
  ]);
  // More sold than counted has no number to show: he types a fresh count.
  const left = stock?.level?.left;
  const record = stock ? { ...found, stock: left != null && left >= 0 ? left : null } : found;
  const note = stock?.level?.counted ? { ...stockLabel(stock.level, stock.unit), story: stockStory(stock.level, stock.unit) } : null;
  const lines = saved.map((l) => ({ priceId: l.priceId, item: l.item, unit: l.unit ?? "", qty: String(+l.qty.toFixed(2)), unitPrice: l.unitPrice.toFixed(2) }));
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <PageHeader title={`Edit ${def.singular}`} back={{ href: def.listPath, label: def.title }} />
      {note ? <p className="text-sm text-stone-600"><span className={`mr-2 pill pill-${note.tone}`}>{note.text}</span>{note.story}</p> : null}
      <div>
        <RecordForm entity={entity} record={record} refs={refs} today={todayISO()} priceList={priceList} customers={customers} lines={lines} />
      </div>
      {sales ? <InvoiceCard id={n} /> : null}
      <DeleteButton entity={entity} id={n} what={def.singular} />
      {entity === "sales" ? <PriceHelper /> : null}
    </div>
  );
}
