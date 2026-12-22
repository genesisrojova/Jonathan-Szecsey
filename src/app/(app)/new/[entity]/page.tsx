import { notFound } from "next/navigation";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { nextInvoiceNo, refOptions, allCustomers } from "@/lib/records";
import { RecordForm } from "@/components/RecordForm";
import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/format";
import { PriceHelper, priceOptions } from "@/components/PriceHelper";

export default async function NewPage({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ back?: string }> }) {
  const { entity } = await params;
  const { back } = await searchParams;
  if (!isEntityKey(entity)) notFound();
  const def = ENTITIES[entity];
  const sales = entity === "sales";
  const [refs, priceList, invoiceNo, customers] = await Promise.all([refOptions(), sales ? priceOptions() : undefined, sales ? nextInvoiceNo() : undefined, sales ? allCustomers() : undefined]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Add ${/^[aeiou]/i.test(def.singular) ? "an" : "a"} ${def.singular}`} intro={def.intro} back={{ href: back?.startsWith("/") && !back.startsWith("//") ? back : def.listPath, label: "Back" }} />
      <div>
        <RecordForm entity={entity} refs={refs} today={todayISO()} back={back} priceList={priceList} customers={customers} defaults={invoiceNo ? { invoiceNo } : undefined} />
      </div>
      {entity === "sales" ? <PriceHelper /> : null}
    </div>
  );
}
