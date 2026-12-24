import { AddButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable, Stat, Stats } from "@/components/ui";
import { ENTITIES } from "@/lib/entities";
import { getYear, loadYear } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Equipment" };

export default async function EquipmentPage() {
  const d = await loadYear(await getYear());
  const total = d.equipment.reduce((a, e) => a + e.cost, 0);
  return (
    <div>
      <PageHeader history title={`Equipment ${d.year}`} intro={ENTITIES.equipment.intro} actions={<AddButton href="/new/equipment" label="Add equipment" />} />
      <SearchBox scope="equipment" barClass="mb-6" />
      <Stats>
        <Stat label="Bought this year" value={money(total)} note="Not in monthly profit. The CPA decides the deduction." />
      </Stats>
      {d.equipment.length === 0 ? (
        <Empty>No big purchases logged for this year.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Item" }, { label: "Bought" }, { label: "Cost", num: true }, { label: "Seller" }, { label: "Paid with" }, { label: "New/used" }, { label: "Receipt" }, { label: "Sold/retired" }, { label: "" }]}
          rows={d.equipment.map((e) => ({
            key: e.id,
            cells: [
              e.item,
              fmtDate(e.dateBought),
              money(e.cost),
              e.seller ?? "",
              e.paidWith ?? "",
              e.newOrUsed ?? "",
              e.fileId ? <FileLink id={e.fileId} /> : <span className="pill pill-red">Missing</span>,
              e.dateRetired ? `${fmtDate(e.dateRetired)}${e.soldFor != null ? ` for ${money(e.soldFor)}` : ""}` : "",
              <EditLink key="e" entity="equipment" id={e.id} />,
            ],
            phone: {
              href: `/edit/equipment/${e.id}`,
              date: e.dateBought,
              title: e.item,
              amount: money(e.cost),
              lines: [
                [e.seller, e.paidWith, e.newOrUsed].filter(Boolean).join(" · "),
                e.dateRetired ? `Sold or retired ${fmtDate(e.dateRetired)}${e.soldFor != null ? ` for ${money(e.soldFor)}` : ""}` : null,
              ],
              foot: e.fileId ? <FileLink id={e.fileId} label="View receipt" /> : <span className="pill pill-red">Missing receipt</span>,
            },
          }))}
        />
      )}
      <HistoryBox section="equipment" />
    </div>
  );
}
