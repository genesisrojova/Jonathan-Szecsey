import { AddButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable } from "@/components/ui";
import { ENTITIES } from "@/lib/entities";
import { customerSetup, customerTotals, getYear, loadYear, st5Missing } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";
import { SearchBox } from "@/components/SearchBox";
import { HistoryBox } from "@/components/HistoryBox";

export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  const d = await loadYear(await getYear());
  const rows = customerTotals(d);
  return (
    <div>
      <PageHeader history title="Customers" intro={`${ENTITIES.customers.intro} A red row is a restaurant buying to resell without an ST-5 on file.`} actions={<AddButton href="/new/customers" label="Add customer" />} />
      <SearchBox scope="customers" barClass="mb-6" />
      {rows.length === 0 ? (
        <Empty>Add each restaurant and regular customer once. Sales then pick from this list.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Customer" }, { label: "Type" }, { label: "Contact" }, { label: "Pays by" }, { label: "Terms" }, { label: "New-buyer setup" }, { label: "ST-5" }, { label: `Sales ${d.year}`, num: true }, { label: "Unpaid", num: true }, { label: "" }]}
          rows={rows.map((c) => {
            const setup = customerSetup(c);
            const st5 =
              c.st5OnFile === "Yes" ? (
                <span className="pill pill-green">On file {c.st5Date ? fmtDate(c.st5Date) : ""} {c.st5FileId ? <FileLink id={c.st5FileId} label="view" /> : null}</span>
              ) : st5Missing(c) ? (
                <span className="pill pill-red">Missing</span>
              ) : (
                <span className="text-stone-500">{c.buysToResell === "Yes" ? "Missing" : "Not needed"}</span>
              );
            const contact = [c.contact, c.phoneEmail].filter(Boolean).join(" · ");
            return {
            key: c.id,
            tone: st5Missing(c) ? "red" : undefined,
            cells: [
              <span key="n" className="font-medium text-leaf-900">{c.name}</span>,
              c.type ?? "",
              contact,
              c.payMethod ?? "",
              c.terms ?? "",
              setup.missing.length === 0 ? (
                <span key="s" className="pill pill-green">All set</span>
              ) : (
                <span key="s" className="block min-w-40 text-[13px]">
                  <span className="pill pill-amber">{setup.done} of {setup.total}</span>
                  <span className="mt-1.5 block text-stone-600">Still to do: {setup.missing.join(", ")}</span>
                </span>
              ),
              st5,
              money(c.salesTotal),
              c.unpaid ? <span className="font-semibold text-wheat-700">{money(c.unpaid)}</span> : money(0),
              <EditLink key="e" entity="customers" id={c.id} />,
            ],
            phone: {
              href: `/edit/customers/${c.id}`,
              title: c.name,
              amount: money(c.salesTotal),
              lines: [
                contact,
                [c.type, c.payMethod, c.terms].filter(Boolean).join(" · "),
                setup.missing.length ? `Setup ${setup.done} of ${setup.total}. Still to do: ${setup.missing.join(", ")}` : null,
              ],
              foot: (
                <>
                  {c.unpaid ? <span className="pill pill-amber">{money(c.unpaid)} unpaid</span> : null}
                  <span className="flex items-center gap-1.5 text-stone-600">ST-5 {st5}</span>
                  {setup.missing.length === 0 ? <span className="pill pill-green">All set up</span> : null}
                </>
              ),
            },
            };
          })}
        />
      )}
      <HistoryBox section="customers" />
    </div>
  );
}
