import { notFound } from "next/navigation";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { refOptions } from "@/lib/records";
import { RecordForm } from "@/components/RecordForm";
import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/format";
import { PriceHelper } from "@/components/PriceHelper";

export default async function NewPage({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ back?: string }> }) {
  const { entity } = await params;
  const { back } = await searchParams;
  if (!isEntityKey(entity)) notFound();
  const def = ENTITIES[entity];
  const refs = await refOptions();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={`Add ${/^[aeiou]/i.test(def.singular) ? "an" : "a"} ${def.singular}`} intro={def.intro} />
      <div className="card">
        <RecordForm entity={entity} refs={refs} today={todayISO()} back={back} />
      </div>
      {entity === "sales" ? <PriceHelper /> : null}
    </div>
  );
}
