import { AddButton, EditLink, Empty, FileLink, PageHeader, ResponsiveTable } from "@/components/ui";
import { ENTITIES } from "@/lib/entities";
import { customerSetup, customerTotals, getYear, loadYear, st5Missing } from "@/lib/reports";
import { fmtDate, money } from "@/lib/format";

export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  const d = await loadYear(await getYear());
  const rows = customerTotals(d);
  return (
    <div>
      <PageHeader title="Customers" intro={`${ENTITIES.customers.intro} A red row is a restaurant buying to resell without an ST-5 on file.`} actions={<AddButton href="/new/customers" label="Add customer" />} />
      {rows.length === 0 ? (
        <Empty>Add each restaurant and regular customer once. Sales then pick from this list.</Empty>
      ) : (
        <ResponsiveTable
          head={[{ label: "Customer" }, { label: "Type" }, { label: "Contact" }, { label: "Pays by" }, { label: "Terms" }, { label: "New-buyer setup" }, { label: "ST-5" }, { label: `Sales ${d.year}`, num: true }, { label: "Unpaid", num: true }, { label: "" }]}
          rows={rows.map((c) => ({
            key: c.id,
            tone: st5Missing(c) ? "red" : undefined,
            cells: [
              c.name,
              c.type ?? "",
              [c.contact, c.phoneEmail].filter(Boolean).join(" · "),
              c.payMethod ?? "",
              c.terms ?? "",
              (() => {
                const st = customerSetup(c);
                return st.missing.length === 0 ? (
                  <span key="s" className="pill pill-green">All set</span>
                ) : (
                  <span key="s" className="text-xs">
                    <span className="pill pill-amber">{st.done} of {st.total}</span>
                    <span className="mt-1 block text-stone-600">Still to do: {st.missing.join(", ")}</span>
                  </span>
                );
              })(),
              c.st5OnFile === "Yes" ? (
                <span className="pill pill-green">On file {c.st5Date ? fmtDate(c.st5Date) : ""} {c.st5FileId ? <FileLink id={c.st5FileId} label="view" /> : null}</span>
              ) : st5Missing(c) ? (
                <span className="pill pill-red">Missing</span>
              ) : (
                <span className="text-stone-500">{c.buysToResell === "Yes" ? "Missing" : "Not needed"}</span>
              ),
              money(c.salesTotal),
              c.unpaid ? <span className="font-semibold text-amber-700">{money(c.unpaid)}</span> : money(0),
              <EditLink key="e" entity="customers" id={c.id} />,
            ],
          }))}
        />
      )}
    </div>
  );
}
