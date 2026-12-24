import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings, loadYear, monthlySummary } from "./reports";
import { buildMonthWorkbook } from "./export";
import { buildReceiptsZip } from "./receipts-zip";
import { receiptFileNames } from "@/app/export/receipts/names";
import { emailConfigured, sendEmail, type MailAttachment } from "./mailer";
import { BUSINESS_NAME, MONTHS } from "./constants";
import { findEmail } from "./email";
import { todayISO } from "./format";
import { logHistory, type Who } from "./history";

const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
/** Keep the email well under the email service's 40 MB limit. */
const MAX_ZIP_BYTES = 25 * 1024 * 1024;

/** The month before today's (Georgia time), as { year, month } with month 1-12. */
export function lastMonth(today = todayISO()) {
  const [y, m] = today.split("-").map(Number);
  return m === 1 ? { year: y - 1, month: 12 } : { year: y, month: m - 1 };
}

export const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`;

/** Recipients: the monthly-summary email, plus the business email so Jonathan keeps a copy. */
export function summaryRecipients(s: { bookkeeperEmail: string | null; email: string | null }) {
  return [...new Set([findEmail(s.bookkeeperEmail), findEmail(s.email)].filter(Boolean) as string[])];
}

/** Emails one month's summary (Excel) and receipts (zip). month is 1-12. `who` is null when it goes out on its own. */
export async function sendMonthlySummary(year: number, month: number, who: Who) {
  if (!emailConfigured()) return { ok: false as const, error: "Email sending is not set up." };
  const settings = await getSettings();
  const to = summaryRecipients(settings);
  if (!to.length) return { ok: false as const, error: "Add an email for monthly summaries in Settings first." };
  const d = await loadYear(year);
  const m = monthlySummary(d);
  const i = month - 1;
  const names = await receiptFileNames(d);
  const xlsx = await buildMonthWorkbook(d, i, new Map([...names].map(([id, v]) => [id, v.zipName])));
  const zip = await buildReceiptsZip(d, month);
  const biz = BUSINESS_NAME;
  const attachments: MailAttachment[] = [{ filename: `Abundant-Harvest-${MONTHS[i]}-${year}.xlsx`, content: Buffer.from(xlsx) }];
  const zipFits = zip.bytes.byteLength <= MAX_ZIP_BYTES;
  if (zipFits && zip.count) attachments.push({ filename: `Abundant-Harvest-Receipts-${monthKey(year, month)}.zip`, content: zip.bytes });
  const text = [
    `Hi,`,
    ``,
    `Here are the ${FULL[i]} ${year} books for ${biz}.`,
    `Money in: ${usd(m.totalIn[i])}`,
    `Money out: ${usd(m.totalOut[i])}`,
    `Profit: ${usd(m.profit[i])}`,
    ``,
    zipFits
      ? zip.count
        ? `Attached: the monthly summary (Excel) and that month's ${zip.count} receipts and documents (zip).`
        : `Attached: the monthly summary (Excel). No receipts were attached to that month's entries.`
      : `Attached: the monthly summary (Excel). The receipts zip was too big for email; download it from the app's dashboard.`,
    ``,
    `Sent from Abundant Harvest Books.`,
  ].join("\n");
  const sent = await sendEmail({ to, subject: `${biz} books: ${FULL[i]} ${year}`, text, replyTo: findEmail(settings.email), attachments });
  if (!sent.ok) return sent;
  await db.update(schema.businessInfo).set({ monthlyEmailLastSent: monthKey(year, month), updatedAt: new Date() }).where(eq(schema.businessInfo.id, 1));
  await logHistory(db, who, { action: "sent", section: "settings", kind: "monthly summary", title: `${FULL[i]} ${year}`, details: [{ label: "Sent to", from: null, to: to.join(", ") }] });
  return { ok: true as const, to };
}
