import "server-only";
import { and, asc, count, desc, eq, isNull, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import type { HistoryDetail } from "@/db/schema";
import { ENTITIES, type EntityKey } from "./entities";
import { fmtDate, money, pct } from "./format";
import { MONTHS } from "./constants";

/** The database, or a transaction on it. */
export type Db = Pick<typeof db, "select" | "insert">;
/** Who is making a change. Null is the app itself, like the automatic monthly email. */
export type Who = { id: number; name: string; owner: boolean } | null;

/** The pages the history can be narrowed to, in menu order. */
export const SECTIONS = {
  sales: { label: "Sales", href: "/sales" },
  expenses: { label: "Expenses", href: "/expenses" },
  mileage: { label: "Mileage", href: "/mileage" },
  equipment: { label: "Equipment", href: "/equipment" },
  labor: { label: "Labor", href: "/labor" },
  customers: { label: "Customers", href: "/customers" },
  prices: { label: "Price list", href: "/prices" },
  salesTax: { label: "Sales tax", href: "/sales-tax" },
  deadlines: { label: "Deadlines", href: "/deadlines" },
  cpa: { label: "CPA packet", href: "/cpa" },
  settings: { label: "Settings", href: "/settings" },
} as const;
export type SectionKey = keyof typeof SECTIONS;
export const isSection = (k: string | undefined): k is SectionKey => !!k && Object.hasOwn(SECTIONS, k);

export const SECTION_OF: Record<EntityKey, SectionKey> = {
  sales: "sales", expenses: "expenses", mileage: "mileage", equipment: "equipment", labor: "labor",
  workers: "labor", customers: "customers", prices: "prices", deadlines: "deadlines",
};

type Entry = {
  action: "added" | "changed" | "removed" | "sent";
  section: SectionKey;
  kind: string;
  entity?: EntityKey;
  recordId?: number;
  title: string;
  details?: HistoryDetail[];
};

/** Writes one line of history. Call it in the same transaction as the change itself. */
export async function logHistory(tx: Db, who: Who, e: Entry) {
  await tx.insert(schema.history).values({ ...e, title: e.title.slice(0, 200), userId: who?.id ?? null, userName: who?.name ?? "The app", notify: !!who && !who.owner });
}

// ---------- describing an entry ----------

/** `raw` decides whether a value changed; `text` is what people read. */
type Line = { label: string; text: string | null; raw: string };
type Row = Record<string, unknown>;

async function nameOf(tx: Db, ref: "customers" | "workers", id: unknown) {
  const t = ref === "customers" ? schema.customers : schema.workers;
  const [row] = await tx.select({ name: t.name }).from(t).where(eq(t.id, Number(id)));
  return row?.name ?? null;
}

/** Every filled-in value of an entry, the way its form names it. */
export async function describe(tx: Db, key: EntityKey, row: Row): Promise<Line[]> {
  const out: Line[] = [];
  const add = (label: string, v: unknown, text: string | null) => out.push({ label, text, raw: v == null ? "" : String(v) });
  for (const f of ENTITIES[key].fields) {
    if (!f.virtual) {
      const v = row[f.name];
      let text: string | null = v == null || v === "" ? null : String(v);
      if (text != null) {
        if (f.type === "money") text = money(Number(v));
        else if (f.type === "date") text = fmtDate(text);
        else if (f.type === "ref") text = await nameOf(tx, f.ref!, v);
        else if (f.type === "file") {
          const [file] = await tx.select({ name: schema.files.fileName }).from(schema.files).where(eq(schema.files.id, Number(v)));
          text = file?.name ?? "A file";
        }
      }
      add(f.label.replace(/ \(\$\)$/, ""), v, text);
    }
    if (f.other?.column) {
      const v = row[f.other.column] as string | null;
      add(f.other.label, v, v || null);
    }
  }
  if (key === "sales" && row.id) {
    const items = await tx.select().from(schema.saleItems).where(eq(schema.saleItems.saleId, Number(row.id))).orderBy(asc(schema.saleItems.sortOrder), asc(schema.saleItems.id));
    const text = items.map((l) => `${+l.qty.toFixed(2)}${l.unit ? ` ${l.unit}` : ""} ${l.item} at ${money(l.unitPrice)}`).join(", ");
    add("Items", text, text || null);
  }
  return out;
}

/** What is different between two descriptions. An empty list stands for "no entry". */
export function diff(before: Line[], after: Line[]): HistoryDetail[] {
  const old = new Map(before.map((l) => [l.label, l]));
  const now = new Map(after.map((l) => [l.label, l]));
  const out: HistoryDetail[] = [];
  for (const label of new Set([...old.keys(), ...now.keys()])) {
    const a = old.get(label);
    const b = now.get(label);
    if ((a?.raw ?? "") === (b?.raw ?? "")) continue;
    if (a?.text == null && b?.text == null) continue;
    out.push({ label, from: a?.text ?? null, to: b?.text ?? null });
  }
  return out;
}

/** A short name for an entry, like "Invoice 1004, Chef Marco's Bistro". */
export async function titleOf(tx: Db, key: EntityKey, row: Row): Promise<string> {
  const s = (k: string) => (row[k] ? String(row[k]) : "");
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");
  switch (key) {
    case "sales":
      return join(s("invoiceNo") && `Invoice ${s("invoiceNo")}`, (row.customerId ? await nameOf(tx, "customers", row.customerId) : "") || s("kindName"), money(Number(row.amount)));
    case "expenses":
      return join(s("vendor") || s("description") || s("category"), money(Number(row.amount)));
    case "mileage":
      return join(s("purpose") || s("toPlace"), `${row.miles} miles`, fmtDate(s("date")));
    case "labor":
      return join((row.workerId ? await nameOf(tx, "workers", row.workerId) : "") || s("description"), money(Number(row.amount)));
    case "equipment":
    case "prices":
      return s("item");
    case "deadlines":
      return s("what");
    default:
      return s("name");
  }
}

// ---------- settings ----------

const SETTING_LABELS: Record<string, string> = {
  formedOn: "Date the LLC was formed", ein: "EIN (federal tax ID)", address: "Business address", phone: "Phone", email: "Business email",
  salesTaxNumber: "Georgia sales tax number", salesTaxFrequency: "Sales tax filing frequency", gateCardNumber: "GATE card number", gateCardExpires: "GATE card expires",
  bankName: "Business bank", checkingLast4: "Checking account (last 4 digits)", cardLast4: "Business card (last 4 digits)", paymentApps: "Apps used to get paid",
  cpaName: "CPA name", cpaFirm: "CPA firm", cpaPhone: "CPA phone", cpaEmail: "CPA email", cpaContactOk: "OK to contact the CPA", pastPenalties: "Penalties paid last time",
  bookkeeperEmail: "Email for monthly summaries", monthlyEmailAuto: "Send the monthly summary automatically", taxYear: "Tax year", threshold1099: "1099 threshold per worker",
  seTaxRate: "Self-employment tax rate", federalRate: "Federal income tax rate", stateRate: "Georgia income tax rate",
};

export function describeSettings(row: Row): Line[] {
  return Object.entries(SETTING_LABELS).map(([k, label]) => {
    const v = row[k];
    let text: string | null = v == null || v === "" ? null : String(v);
    if (text != null) {
      if (typeof v === "boolean") text = v ? "On" : "Off";
      else if (k.endsWith("Rate")) text = pct(Number(v));
      else if (k === "threshold1099") text = money(Number(v));
      else if (k === "formedOn" || k === "gateCardExpires") text = fmtDate(text);
    }
    return { label, text, raw: v == null ? "" : String(v) };
  });
}

/** "03", "Q2" or "Y" of a year, in words. */
export const periodName = (year: number, period: string) => (period === "Y" ? `All of ${year}` : period.startsWith("Q") ? `${period} ${year}` : `${MONTHS[Number(period) - 1]} ${year}`);

// ---------- reading it ----------

export type HistoryRow = typeof schema.history.$inferSelect;
export const HISTORY_PAGE = 40;

export async function readHistory({ section, person, page = 1 }: { section?: SectionKey; person?: string; page?: number }) {
  const h = schema.history;
  const where = and(section ? eq(h.section, section) : undefined, person ? eq(h.userName, person) : undefined);
  const [rows, [{ total }], people] = await Promise.all([
    db.select().from(h).where(where).orderBy(desc(h.at), desc(h.id)).limit(HISTORY_PAGE).offset((page - 1) * HISTORY_PAGE),
    db.select({ total: count() }).from(h).where(where),
    db.selectDistinct({ name: h.userName }).from(h).orderBy(asc(h.userName)),
  ]);
  return { rows, total, people: people.map((p) => p.name) };
}

const unseen = and(eq(schema.history.notify, true), isNull(schema.history.seenAt));

/** Changes other people made that Jonathan hasn't seen yet, newest first. Nobody else is told. */
export async function changesToSee(me: { owner: boolean }, limit = 10) {
  if (!me.owner) return { rows: [] as HistoryRow[], total: 0 };
  const [rows, [{ total }]] = await Promise.all([
    db.select().from(schema.history).where(unseen).orderBy(desc(schema.history.at), desc(schema.history.id)).limit(limit),
    db.select({ total: count() }).from(schema.history).where(unseen),
  ]);
  return { rows, total };
}

/** `upTo` is the newest change he was shown, so one made a second ago isn't cleared unseen. */
export async function markSeen(upTo: number) {
  await db.update(schema.history).set({ seenAt: new Date() }).where(and(unseen, lte(schema.history.id, upTo)));
}

export async function historyEntry(id: number) {
  const [row] = await db.select().from(schema.history).where(eq(schema.history.id, id));
  return row ?? null;
}

/** "Casey (CPA) changed an expense" */
export const sentence = (h: HistoryRow) => `${h.userName} ${h.action} ${/^[aeiou]/i.test(h.kind) ? "an" : "a"} ${h.kind}`;
