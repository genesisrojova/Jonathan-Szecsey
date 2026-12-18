import { notFound } from "next/navigation";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { getRecord, refOptions } from "@/lib/records";
import { RecordForm } from "@/components/RecordForm";
import { DeleteButton, PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/format";
import { PriceHelper } from "@/components/PriceHelper";

export default async function EditPage({ params }: { params: Promise<{ entity: string; id: string }> }) {
  const { entity, id } = await params;
  if (!isEntityKey(entity)) notFound();
  const n = Number(id);
  if (!Number.isInteger(n)) notFound();
  const def = ENTITIES[entity];
  const [record, refs] = await Promise.all([getRecord(entity, n), refOptions()]);
  if (!record) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title={`Edit ${def.singular}`} />
      <div className="card">
        <RecordForm entity={entity} record={record} refs={refs} today={todayISO()} />
      </div>
      <DeleteButton entity={entity} id={n} what={def.singular} />
      {entity === "sales" ? <PriceHelper /> : null}
    </div>
  );
}
