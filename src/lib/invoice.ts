import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { and, asc, eq, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./reports";
import { getSaleLines, lineTotal } from "./records";
import { fmtDate, money, todayISO } from "./format";
import { findEmail } from "./email";

export async function loadInvoice(id: number) {
  const [sale] = await db.select().from(schema.sales).where(eq(schema.sales.id, id));
  if (!sale) return null;
  const [customer] = sale.customerId ? await db.select().from(schema.customers).where(eq(schema.customers.id, sale.customerId)) : [];
  const [lines, settings, credits] = await Promise.all([
    getSaleLines(id),
    getSettings(),
    // Credits from earlier orders that Jonathan took off this invoice.
    db
      .select({ id: schema.sales.id, date: schema.sales.date, invoiceNo: schema.sales.invoiceNo, description: schema.sales.description, amount: schema.sales.amount, salesTax: schema.sales.salesTax })
      .from(schema.sales)
      .where(and(eq(schema.sales.creditOnSaleId, id), lt(schema.sales.amount, 0)))
      .orderBy(asc(schema.sales.date), asc(schema.sales.id)),
  ]);
  return { sale, customer: customer ?? null, lines, settings, credits };
}

export type Invoice = NonNullable<Awaited<ReturnType<typeof loadInvoice>>>;

export const isCreditSale = (s: { amount: number }) => s.amount < 0;

/** Total of the credits taken off an invoice, as a positive number. */
export const creditsTotal = (inv: { credits: { amount: number; salesTax: number | null }[] }) =>
  Math.round(inv.credits.reduce((a, c) => a + Math.abs(c.amount) + Math.abs(c.salesTax ?? 0), 0) * 100) / 100;

/** What the customer pays on this invoice after credits (never below zero). */
export const amountDue = (inv: Invoice) => Math.max(0, Math.abs(inv.sale.amount) + Math.abs(inv.sale.salesTax ?? 0) - creditsTotal(inv));

export function invoiceTitle(inv: Invoice) {
  const kind = isCreditSale(inv.sale) ? "Credit" : "Invoice";
  return `${kind}${inv.sale.invoiceNo ? ` #${inv.sale.invoiceNo}` : ""}`;
}

export function invoiceFileName(inv: Invoice) {
  const kind = isCreditSale(inv.sale) ? "Credit" : "Invoice";
  return `Abundant-Harvest-${kind}-${(inv.sale.invoiceNo ?? String(inv.sale.id)).replace(/[^a-zA-Z0-9-]+/g, "")}.pdf`;
}

export const customerEmail = (c: { billingEmail: string | null; phoneEmail: string | null } | null) =>
  (c?.billingEmail && findEmail(c.billingEmail)) || findEmail(c?.phoneEmail) || null;

/** The standard PDF fonts only cover basic Latin characters. */
const clean = (s: string | null | undefined) =>
  (s ?? "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const out: string[] = [];
  for (const para of clean(text).split(/\r?\n/)) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

const GREEN = rgb(0.12, 0.37, 0.23);
const GREY = rgb(0.35, 0.35, 0.33);
const LINE = rgb(0.85, 0.84, 0.8);

/** A one-page (or more, for long orders) PDF invoice or credit note. */
export async function buildInvoicePdf(inv: Invoice) {
  const { sale, customer, lines, settings: s } = inv;
  const credit = isCreditSale(sale);
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  pdf.setTitle(`${s.legalName ?? "Abundant Harvest LLC"} ${invoiceTitle(inv)}`);
  pdf.setAuthor(s.legalName ?? "Abundant Harvest LLC");

  const W = 612;
  const H = 792;
  const M = 50;
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H - M;
  const text = (t: string, x: number, yy: number, o: { size?: number; f?: PDFFont; color?: ReturnType<typeof rgb>; right?: boolean } = {}) => {
    const size = o.size ?? 10;
    const f = o.f ?? font;
    const str = clean(t);
    const xx = o.right ? x - f.widthOfTextAtSize(str, size) : x;
    page.drawText(str, { x: xx, y: yy, size, font: f, color: o.color ?? rgb(0.12, 0.16, 0.12) });
  };
  const newPageIfNeeded = (need: number) => {
    if (y - need < M + 40) {
      page = pdf.addPage([W, H]);
      y = H - M;
    }
  };

  // Header: business on the left, title on the right
  text(s.legalName ?? "Abundant Harvest LLC", M, y, { size: 18, f: bold, color: GREEN });
  text(credit ? "CREDIT" : "INVOICE", W - M, y, { size: 18, f: bold, color: GREEN, right: true });
  y -= 18;
  for (const l of [s.address, s.phone, s.email].filter(Boolean) as string[]) {
    text(l, M, y, { color: GREY });
    y -= 13;
  }
  let ry = H - M - 18;
  const meta: [string, string][] = [
    [credit ? "Credit #" : "Invoice #", sale.invoiceNo ?? String(sale.id)],
    ["Date", fmtDate(sale.date)],
  ];
  if (!credit) {
    if (customer?.terms) meta.push(["Terms", customer.terms]);
    if (sale.dueDate) meta.push(["Due", fmtDate(sale.dueDate)]);
  }
  for (const [k, v] of meta) {
    text(k, W - M - 110, ry, { color: GREY });
    text(v, W - M, ry, { f: bold, right: true });
    ry -= 13;
  }
  y = Math.min(y, ry) - 20;

  // Bill to
  text(credit ? "CREDIT TO" : "BILL TO", M, y, { size: 9, f: bold, color: GREY });
  y -= 14;
  const billTo = customer ? [customer.name, customer.contact, customerEmail(customer) ?? customer.phoneEmail] : ["(No customer picked)"];
  for (const l of billTo.filter(Boolean) as string[]) {
    text(l, M, y, { f: l === billTo[0] ? bold : font });
    y -= 13;
  }
  y -= 16;

  // Lines table
  const cols = { item: M, qty: 360, price: 450, total: W - M };
  const header = () => {
    page.drawRectangle({ x: M - 6, y: y - 5, width: W - 2 * M + 12, height: 20, color: rgb(0.93, 0.95, 0.92) });
    text("Item", cols.item, y, { f: bold, size: 9 });
    text("Qty", cols.qty, y, { f: bold, size: 9, right: true });
    text("Price", cols.price, y, { f: bold, size: 9, right: true });
    text("Amount", cols.total, y, { f: bold, size: 9, right: true });
    y -= 22;
  };
  header();
  const rows = lines.length
    ? lines.map((l) => ({
        item: l.item,
        qty: `${+l.qty.toFixed(2)}${l.unit ? ` ${l.unit}` : ""}`,
        price: money(l.unitPrice),
        total: money(lineTotal(l)),
      }))
    : [{ item: sale.description || "Produce", qty: "", price: "", total: money(Math.abs(sale.amount)) }];
  for (const r of rows) {
    const itemLines = wrap(r.item, font, 10, cols.qty - cols.item - 60);
    newPageIfNeeded(itemLines.length * 13 + 8);
    if (y > H - M - 5) header();
    itemLines.forEach((l, i) => text(l, cols.item, y - i * 13));
    text(r.qty, cols.qty, y, { right: true });
    text(r.price, cols.price, y, { right: true });
    text(r.total, cols.total, y, { right: true });
    y -= itemLines.length * 13 + 6;
    page.drawLine({ start: { x: M - 6, y: y + 2 }, end: { x: W - M + 6, y: y + 2 }, thickness: 0.5, color: LINE });
    y -= 8;
  }

  // Totals
  newPageIfNeeded(80);
  const tax = Math.abs(sale.salesTax ?? 0);
  const sub = Math.abs(sale.amount);
  const totals: [string, string, boolean][] = [];
  if (tax) totals.push(["Subtotal", money(sub), false], ["Sales tax", money(tax), false]);
  const less = credit ? 0 : creditsTotal(inv);
  if (less) {
    totals.push(["Order total", money(sub + tax), false]);
    for (const c of inv.credits) {
      totals.push([`Less credit${c.invoiceNo ? ` #${c.invoiceNo}` : ""} (${fmtDate(c.date)})`, `-${money(Math.abs(c.amount) + Math.abs(c.salesTax ?? 0))}`, false]);
    }
  }
  const due = credit ? sub + tax : amountDue(inv);
  totals.push([credit ? "Credit total" : less ? "Amount due" : "Total", money(due), true]);
  y -= 4;
  for (const [k, v, b] of totals) {
    text(k, cols.price, y, { f: b ? bold : font, size: b ? 12 : 10, right: true });
    text(v, cols.total, y, { f: b ? bold : font, size: b ? 12 : 10, right: true });
    y -= b ? 18 : 14;
  }
  y -= 6;
  if (!credit) {
    const status = sale.datePaid
      ? `PAID ${fmtDate(sale.datePaid)}${sale.payMethod ? ` (${sale.payMethod})` : ""}. Thank you!`
      : sale.dueDate && sale.dueDate < todayISO()
        ? `PAST DUE since ${fmtDate(sale.dueDate)}`
        : `Amount due${sale.dueDate ? ` by ${fmtDate(sale.dueDate)}` : ""}: ${money(due)}`;
    text(status, cols.total, y, { f: bold, color: sale.datePaid ? GREEN : rgb(0.6, 0.25, 0.15), right: true });
    y -= 24;
  }

  if (credit) {
    text("This credit comes off your next order.", cols.total, y, { f: bold, color: GREEN, right: true });
    y -= 24;
  }

  if (sale.notes) {
    newPageIfNeeded(40);
    text("Notes", M, y, { size: 9, f: bold, color: GREY });
    y -= 13;
    for (const l of wrap(sale.notes, font, 10, W - 2 * M)) {
      newPageIfNeeded(14);
      text(l, M, y);
      y -= 13;
    }
  }

  const footer = s.paymentApps ? `Ways to pay: check, ${s.paymentApps}.` : "Thank you for your business.";
  pdf.getPages().forEach((p, i, all) => {
    p.drawText(clean(footer), { x: M, y: M - 10, size: 9, font, color: GREY });
    if (all.length > 1) p.drawText(`Page ${i + 1} of ${all.length}`, { x: W - M - 60, y: M - 10, size: 9, font, color: GREY });
  });
  return pdf.save();
}
