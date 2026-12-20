import { fmtDate, money } from "./format";

export function findEmail(text: string | null | undefined) {
  return text?.match(/[^\s,;<>]+@[^\s,;<>]+\.[a-z]{2,}/i)?.[0] ?? null;
}

const mailto = (to: string, subject: string, body: string) =>
  `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** A ready-to-send payment reminder for an unpaid sale, or null when the customer has no email. */
export function reminderLink(
  c: { contact: string | null; phoneEmail: string | null; billingEmail?: string | null; name: string },
  s: { invoiceNo: string | null; date: string; dueDate?: string | null; description: string | null; amount: number },
  business: string | null,
) {
  const to = findEmail(c.billingEmail) ?? findEmail(c.phoneEmail);
  if (!to) return null;
  const biz = business ?? "Abundant Harvest LLC";
  const inv = s.invoiceNo ? `invoice #${s.invoiceNo}` : "the invoice";
  const body = [
    `Hi ${c.contact ?? c.name},`,
    ``,
    `A friendly reminder that ${inv} for the ${fmtDate(s.date)} delivery${s.description ? ` (${s.description})` : ""} is still open: ${money(s.amount)}${s.dueDate ? ` (due ${fmtDate(s.dueDate)})` : ""}.`,
    ``,
    `Thank you!`,
    `Jonathan, ${biz}`,
  ].join("\n");
  return mailto(to, `${biz}: ${inv} for ${fmtDate(s.date)}`, body);
}
