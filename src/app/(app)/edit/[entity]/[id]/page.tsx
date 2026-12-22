import { notFound } from "next/navigation";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { getRecord, getSaleLines, refOptions, allCustomers } from "@/lib/records";
import { RecordForm } from "@/components/RecordForm";
import { DeleteButton, PageHeader } from "@/components/ui";
import { InvoiceCard } from "@/components/InvoiceCard";
import { todayISO } from "@/lib/format";
import { PriceHelper, priceOptions } from "@/components/PriceHelper";

export default async function EditPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  if (!isEntityKey(entity)) notFound();
  const n = Number(id);
  if (!Number.isInteger(n)) notFound();
  const def = ENTITIES[entity];
  const sales = entity === "sales";
  const [record, refs, priceList, saved, customers] = await Promise.all([
    getRecord(entity, n),
    refOptions(),
    sales ? priceOptions() : undefined,
    sales ? getSaleLines(n) : [],
    sales ? allCustomers() : undefined,
  ]);
  if (!record) notFound();
  const lines = saved.map((l) => ({ priceId: l.priceId, item: l.item, unit: l.unit ?? "", qty: String(+l.qty.toFixed(2)), unitPrice: l.unitPrice.toFixed(2) }));
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-8">
      <PageHeader title={`Edit ${def.singular}`} back={{ href: def.listPath, label: def.title }} />
      <div>
        <RecordForm entity={entity} record={record} refs={refs} today={todayISO()} priceList={priceList} customers={customers} lines={lines} />
      </div>
      {sales ? <InvoiceCard id={n} /> : null}
      <DeleteButton entity={entity} id={n} what={def.singular} />
      {entity === "sales" ? <PriceHelper /> : null}
    </div>
  );
}
