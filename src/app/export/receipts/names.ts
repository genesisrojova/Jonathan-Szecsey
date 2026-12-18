import "server-only";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { receiptName } from "@/lib/export";
import type { YearData } from "@/lib/reports";

/** Every file attached to this year's records, with the name it gets in the zip. */
export async function receiptFileNames(d: YearData) {
  const wanted: { id: number; kind: string; date: string; who: string | null | undefined; amount: number }[] = [];
  for (const e of d.expenses) if (e.fileId) wanted.push({ id: e.fileId, kind: "expenses", date: e.date, who: e.vendor, amount: e.amount });
  for (const e of d.equipment) if (e.fileId) wanted.push({ id: e.fileId, kind: "equipment", date: e.dateBought, who: e.item, amount: e.cost });
  for (const s of d.sales) if (s.fileId) wanted.push({ id: s.fileId, kind: "invoices", date: s.date, who: s.customerId ? d.customerById.get(s.customerId)?.name : "sale", amount: s.amount });
  for (const w of d.workers) if (w.fileId) wanted.push({ id: w.fileId, kind: "w9", date: String(d.year), who: w.name, amount: 0 });
  for (const c of d.customers) if (c.st5FileId) wanted.push({ id: c.st5FileId, kind: "st5", date: c.st5Date ?? String(d.year), who: c.name, amount: 0 });
  const out = new Map<number, { zipName: string }>();
  if (!wanted.length) return out;
  const meta = await db.select({ id: schema.files.id, fileName: schema.files.fileName }).from(schema.files).where(inArray(schema.files.id, wanted.map((w) => w.id)));
  const byId = new Map(meta.map((m) => [m.id, m.fileName]));
  for (const w of wanted) {
    const original = byId.get(w.id);
    if (original) out.set(w.id, { zipName: receiptName(w.kind, w.date, w.who, w.amount, w.id, original) });
  }
  return out;
}
