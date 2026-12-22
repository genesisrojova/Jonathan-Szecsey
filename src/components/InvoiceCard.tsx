import { EmailFiles } from "./EmailFiles";
import { amountDue, creditsTotal, customerEmail, invoiceFileName, invoiceTitle, isCreditSale, loadInvoice } from "@/lib/invoice";
import { BUSINESS_NAME } from "@/lib/constants";
import { fmtDate, money } from "@/lib/format";

/** On a sale's edit page: open, download or email the invoice PDF. */
export async function InvoiceCard({ id }: { id: number }) {
  const inv = await loadInvoice(id);
  if (!inv) return null;
  const { sale, customer, settings } = inv;
  const biz = BUSINESS_NAME;
  const title = invoiceTitle(inv);
  const credit = isCreditSale(sale);
  const body = [
    `Hi ${customer?.contact ?? customer?.name ?? "there"},`,
    ``,
    credit
      ? `Attached is ${title.toLowerCase()} for ${money(Math.abs(sale.amount))}. It comes off your next order.`
      : `Attached is ${title.toLowerCase()} for the ${fmtDate(sale.date)} delivery: ${money(amountDue(inv))}${creditsTotal(inv) ? ` after your ${money(creditsTotal(inv))} credit` : ""}${sale.dueDate && !sale.datePaid ? `, due ${fmtDate(sale.dueDate)}` : ""}.`,
    ``,
    `Thank you!`,
    `Jonathan, ${biz}`,
  ].join("\n");
  return (
    <section className="no-print rounded-2xl bg-soil-50 p-5 sm:p-6">
      <h2 className="mb-1">{title}</h2>
      <p className="mb-3 text-sm text-stone-600">
        A PDF made from this sale. Save changes first, then send it.
        {customer && !customerEmail(customer) ? " Add an email on the customer to fill in the To line." : ""}
      </p>
      <div className="flex flex-wrap items-start gap-3">
        <a href={`/invoice/${id}`} target="_blank" rel="noopener" className="btn-secondary">Open PDF</a>
        <EmailFiles
          label={credit ? "Email credit" : "Email invoice"}
          to={customerEmail(customer)}
          subject={`${biz}: ${title}`}
          body={body}
          attachments={[{ url: `/invoice/${id}?download=1`, fileName: invoiceFileName(inv), type: "application/pdf" }]}
        />
      </div>
    </section>
  );
}
