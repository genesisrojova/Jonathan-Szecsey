import "server-only";
import { and, asc, eq, isNull, lt, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { ENTITIES, type EntityKey, type Field } from "./entities";
import { saveUpload, deleteStoredFile } from "./files";
import { termsDays } from "./constants";
import { SECTION_OF, describe, diff, logHistory, titleOf, type Who } from "./history";
import { money } from "./format";
import { changeStock, parseStock } from "./stock";
import { findItem, sameUnit } from "./stock-units";

const r2 = (n: number) => Math.round(n * 100) / 100;

export type SaleLine = { priceId: number | null; item: string; unit: string | null; qty: number; unitPrice: number };

/** Reads the item lines the sale form sends as JSON in "__lines". */
export function parseLines(raw: FormDataEntryValue | null): { lines: SaleLine[]; error?: string } {
  if (typeof raw !== "string" || !raw.trim()) return { lines: [] };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { lines: [], error: "The item lines could not be read. Try again." };
  }
  if (!Array.isArray(data)) return { lines: [] };
  const lines: SaleLine[] = [];
  for (const d of data.slice(0, 60)) {
    const o = (d ?? {}) as Record<string, unknown>;
    const item = String(o.item ?? "").trim().slice(0, 200);
    const qtyRaw = String(o.qty ?? "").trim();
    const priceRaw = String(o.unitPrice ?? "").replace(/[$,\s]/g, "");
    if (!item && !qtyRaw && !priceRaw) continue; // blank row
    const qty = Number(qtyRaw);
    const unitPrice = Number(priceRaw);
    if (!item) return { lines: [], error: "Each item line needs an item name." };
    if (!Number.isFinite(qty) || qty <= 0) return { lines: [], error: `Enter how many for ${item}.` };
    if (!priceRaw || !Number.isFinite(unitPrice) || unitPrice < 0) return { lines: [], error: `Enter a price for ${item}.` };
    const pid = Number(o.priceId);
    lines.push({
      priceId: Number.isInteger(pid) && pid > 0 ? pid : null,
      item,
      unit: String(o.unit ?? "").trim().slice(0, 40) || null,
      qty: Math.round(qty * 100) / 100,
      unitPrice: r2(unitPrice),
    });
  }
  return { lines };
}

export const lineTotal = (l: { qty: number; unitPrice: number }) => r2(l.qty * l.unitPrice);

export function linesSummary(lines: { item: string; unit: string | null; qty: number }[]) {
  return lines.map((l) => `${+l.qty.toFixed(2)}${l.unit ? ` ${l.unit}` : ""} ${l.item}`).join(", ");
}

export async function getSaleLines(saleId: number) {
  return db.select().from(schema.saleItems).where(eq(schema.saleItems.saleId, saleId)).orderBy(asc(schema.saleItems.sortOrder), asc(schema.saleItems.id));
}

function addDays(iso: string, days: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The next invoice number: one more than the highest number used so far, starting at 1001. */
export async function nextInvoiceNo() {
  const rows = await db.select({ n: schema.sales.invoiceNo }).from(schema.sales);
  let max = 1000;
  for (const r of rows) {
    const n = Number(r.n);
    if (Number.isInteger(n) && n > max && n < 1e9) max = n;
  }
  return String(max + 1);
}

export const TABLES = {
  sales: schema.sales,
  expenses: schema.expenses,
  mileage: schema.mileage,
  equipment: schema.equipment,
  labor: schema.laborPayments,
  workers: schema.workers,
  customers: schema.customers,
  prices: schema.prices,
  deadlines: schema.deadlines,
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyTable = any;

export async function getRecord(key: EntityKey, id: number) {
  const t: AnyTable = TABLES[key];
  const [row] = await db.select().from(t).where(eq(t.id, id));
  return (row ?? null) as Record<string, unknown> | null;
}

function parseField(f: Field, raw: FormDataEntryValue | null, previous?: unknown, other?: FormDataEntryValue | null): { value: unknown; error?: string } {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (f.type === "file") return { value: undefined };
  if (!s) {
    if (f.required) return { value: null, error: `${f.label} is required.` };
    return { value: f.type === "money" && f.name === "salesTax" ? 0 : null };
  }
  switch (f.type) {
    case "money":
    case "number": {
      const n = Number(s.replace(/[$,\s]/g, ""));
      if (!Number.isFinite(n)) return { value: null, error: `${f.label} must be a number.` };
      if (n < 0) return { value: null, error: `${f.label} can't be negative.` };
      return { value: f.type === "money" ? Math.round(n * 100) / 100 : n };
    }
    case "date":
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return { value: null, error: `${f.label} must be a date.` };
      return { value: s };
    case "ref": {
      const n = Number(s);
      return Number.isInteger(n) ? { value: n } : { value: null };
    }
    case "select":
      if (f.other && !f.other.column && s === f.other.option) return parseOther(f, other, previous);
      // An older free-text value (from before the field became a list) may be kept as it is.
      if (f.options && !f.options.includes(s) && s !== previous) return { value: null, error: `Pick a ${f.label} from the list.` };
      return { value: s };
    default:
      return { value: s.slice(0, 2000) };
  }
}

/** The name typed after picking "Other". One that matches a choice on the list is saved as that choice. */
function parseOther(f: Field, raw: FormDataEntryValue | null | undefined, previous?: unknown): { value: string | null; error?: string } {
  const name = typeof raw === "string" ? raw.trim().slice(0, 200) : "";
  if (name) return { value: (f.other!.column ? undefined : f.options?.find((o) => o.toLowerCase() === name.toLowerCase())) ?? name };
  // Entries saved before names could be typed keep their plain "Other".
  if (f.other!.column ? previous == null : previous === f.other!.option) return { value: (previous as string) ?? null };
  return { value: null, error: `${f.label}: type a name for “${f.other!.option}”.` };
}

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

export async function saveRecord(key: EntityKey, id: number | null, form: FormData, who: Who): Promise<SaveResult> {
  const def = ENTITIES[key];
  const t: AnyTable = TABLES[key];
  const values: Record<string, unknown> = {};
  const errors: string[] = [];
  const existing = id ? await getRecord(key, id) : null;
  if (id && !existing) return { ok: false, error: "That entry no longer exists." };
  // Read before any file is replaced, so the history can still name the old one.
  const before = existing ? await describe(db, key, existing) : [];
  for (const f of def.fields) {
    if (f.other?.column) {
      // A name typed next to "Other" has its own column. It is cleared when something else is picked.
      const picked = form.get(f.name) === f.other.option;
      const wasPicked = !!existing && (f.virtual || existing[f.name] === f.other.option);
      const name = picked ? parseOther(f, form.get(`${f.name}__other`), wasPicked && !f.virtual ? existing[f.other.column] : false) : { value: null, error: undefined };
      if (name.error) errors.push(name.error);
      values[f.other.column] = name.value;
    }
    if (f.virtual) continue;
    const { value, error } = parseField(f, form.get(f.name), existing?.[f.name], form.get(`${f.name}__other`));
    if (error) errors.push(error);
    else if (value !== undefined) values[f.name] = value;
  }
  // Sales: item lines set the amount and, if left empty, the description.
  const { lines, error: linesError } = key === "sales" ? parseLines(form.get("__lines")) : { lines: [] as SaleLine[] };
  if (linesError) errors.push(linesError);
  if (key === "sales" && lines.length) {
    values.amount = r2(lines.reduce((a, l) => a + lineTotal(l), 0));
    // A description the app wrote from the old items is written again from the new ones.
    const written = id ? linesSummary(await getSaleLines(id)).slice(0, 2000) : "";
    if (!values.description || values.description === written) values.description = linesSummary(lines).slice(0, 2000);
    const i = errors.indexOf("Amount ($) is required.");
    if (i >= 0) errors.splice(i, 1);
  }
  // Items: how many he has is saved as a stock count, but only when he changed it, so a sale made meanwhile isn't undone.
  let recount: { qty: number | null } | null = null;
  if (key === "prices" && form.has("stock")) {
    const { qty, error } = parseStock(form.get("stock"), "How many you have now");
    const { qty: shown } = parseStock(form.get("stock__was"), "");
    if (error) errors.push(error);
    // A number that stays next to a new unit is a count in that unit.
    else if (qty !== shown || (qty != null && !sameUnit(existing?.unit as string | null, values.unit as string | null))) recount = { qty };
  }
  if (errors.length) return { ok: false, error: errors.join(" ") };

  // Credits and refunds are saved as negative amounts, so every total takes them off.
  const kindField = def.fields.find((f) => f.name === "kind" && f.virtual);
  const isCredit = !!kindField && form.get("kind") === kindField.options?.[1];
  if (kindField && typeof values.amount === "number") {
    values.amount = isCredit ? -Math.abs(values.amount) : Math.abs(values.amount);
    if (key === "sales" && typeof values.salesTax === "number") values.salesTax = isCredit ? -Math.abs(values.salesTax) : Math.abs(values.salesTax);
  }
  if (key === "sales") {
    if (isCredit) {
      // A credit is settled when it's given: it never shows as unpaid.
      values.dueDate = null;
      if (!values.datePaid) values.datePaid = values.date;
    } else if (!values.dueDate && typeof values.date === "string") {
      const [c] = values.customerId
        ? await db.select({ terms: schema.customers.terms }).from(schema.customers).where(eq(schema.customers.id, values.customerId as number))
        : [];
      const days = termsDays(c?.terms);
      if (days != null) values.dueDate = addDays(values.date, days);
    }
  }

  // Files: a new upload replaces the old one; "remove" clears it.
  for (const f of def.fields.filter((x) => x.type === "file")) {
    const oldId = (existing?.[f.name] as number | null) ?? null;
    let newId: number | null;
    try {
      newId = await saveUpload(form.get(f.name), f.folder ?? "files");
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
    if (newId) {
      values[f.name] = newId;
      if (oldId) await deleteStoredFile(oldId);
    } else if (form.get(`${f.name}__remove`) === "1" && oldId) {
      values[f.name] = null;
      await deleteStoredFile(oldId);
    }
  }

  // The entry and its line in the history are saved together, or not at all.
  const savedId = await db.transaction(async (tx) => {
    let saved: number;
    if (id) {
      await tx.update(t).set({ ...values, updatedAt: new Date() }).where(eq(t.id, id));
      saved = id;
    } else {
      const [row] = await tx.insert(t).values(values).returning({ id: t.id });
      saved = row.id as number;
    }
    let creditsUsed: { amount: number }[] = [];
    if (key === "sales" && !id && !isCredit && values.customerId) {
      // Jonathan credits a chef on their next order: open credits for this customer come off this new invoice.
      creditsUsed = await tx
        .update(schema.sales)
        .set({ creditOnSaleId: saved, updatedAt: new Date() })
        .where(and(eq(schema.sales.customerId, values.customerId as number), lt(schema.sales.amount, 0), isNull(schema.sales.creditOnSaleId), ne(schema.sales.id, saved)))
        .returning({ amount: schema.sales.amount });
    }
    if (key === "sales") {
      await tx.delete(schema.saleItems).where(eq(schema.saleItems.saleId, saved));
      if (lines.length) {
        // An item typed by hand still counts as the one on the list, so it comes off the stock.
        const list = await tx.select({ id: schema.prices.id, item: schema.prices.item, unit: schema.prices.unit }).from(schema.prices);
        for (const l of lines) l.priceId = list.find((p) => p.id === l.priceId)?.id ?? findItem(list, l.item, l.unit)?.id ?? null;
        await tx.insert(schema.saleItems).values(
          lines.map((l, i) => ({ saleId: saved, priceId: l.priceId, item: l.item, unit: l.unit, qty: l.qty, unitPrice: l.unitPrice, lineTotal: lineTotal(l), sortOrder: i })),
        );
      }
    }
    const [row] = await tx.select().from(t).where(eq(t.id, saved));
    const details = diff(before, await describe(tx, key, row));
    if (recount) {
      const [stock] = await changeStock(tx, [{ priceId: saved, kind: "count", qty: recount.qty }]);
      if (stock.from !== stock.to) details.push({ label: "Stock", from: stock.from, to: stock.to });
    }
    if (creditsUsed.length) details.push({ label: "Earlier credits taken off this invoice", from: null, to: money(creditsUsed.reduce((a, c) => a + c.amount, 0)) });
    // Saving a form without changing anything is not a change.
    if (!id || details.length) {
      await logHistory(tx, who, { action: id ? "changed" : "added", section: SECTION_OF[key], kind: def.singular, entity: key, recordId: saved, title: await titleOf(tx, key, row), details });
    }
    return saved;
  });
  return { ok: true, id: savedId };
}

/** Changes a few values on an entry from a one-tap button, like Mark paid. */
export async function patchRecord(key: EntityKey, id: number, values: Record<string, unknown>, who: Who) {
  const t: AnyTable = TABLES[key];
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(t).where(eq(t.id, id)).for("update");
    if (!old) return;
    const before = await describe(tx, key, old);
    const [row] = await tx.update(t).set({ ...values, updatedAt: new Date() }).where(eq(t.id, id)).returning();
    const details = diff(before, await describe(tx, key, row));
    if (details.length) await logHistory(tx, who, { action: "changed", section: SECTION_OF[key], kind: ENTITIES[key].singular, entity: key, recordId: id, title: await titleOf(tx, key, row), details });
  });
}

export async function deleteRecord(key: EntityKey, id: number, who: Who) {
  const def = ENTITIES[key];
  const t: AnyTable = TABLES[key];
  const existing = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(t).where(eq(t.id, id)).for("update");
    if (!row) return null;
    // Everything the entry held stays readable in the history.
    const details = diff(await describe(tx, key, row), []);
    const title = await titleOf(tx, key, row);
    await tx.delete(t).where(eq(t.id, id));
    // Credits that were taken off a deleted invoice go back to waiting for the next order.
    if (key === "sales") await tx.update(schema.sales).set({ creditOnSaleId: null }).where(eq(schema.sales.creditOnSaleId, id));
    await logHistory(tx, who, { action: "removed", section: SECTION_OF[key], kind: def.singular, title, details });
    return row as Record<string, unknown>;
  });
  if (!existing) return;
  for (const f of def.fields.filter((x) => x.type === "file")) {
    await deleteStoredFile(existing[f.name] as number | null);
  }
}

export type CustomerRecord = typeof schema.customers.$inferSelect;

/** Every customer with all their details, for the sale form. */
export const allCustomers = () => db.select().from(schema.customers).orderBy(schema.customers.name);

export async function refOptions() {
  const [customers, workers] = await Promise.all([
    db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).orderBy(schema.customers.name),
    db.select({ id: schema.workers.id, name: schema.workers.name }).from(schema.workers).orderBy(schema.workers.name),
  ]);
  return { customers, workers };
}
