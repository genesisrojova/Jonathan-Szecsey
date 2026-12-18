import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ENTITIES, type EntityKey, type Field } from "./entities";
import { saveUpload, deleteStoredFile } from "./files";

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

function parseField(f: Field, raw: FormDataEntryValue | null): { value: unknown; error?: string } {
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
      if (f.options && !f.options.includes(s)) return { value: null, error: `Pick a ${f.label} from the list.` };
      return { value: s };
    default:
      return { value: s.slice(0, 2000) };
  }
}

export type SaveResult = { ok: true; id: number } | { ok: false; error: string };

export async function saveRecord(key: EntityKey, id: number | null, form: FormData): Promise<SaveResult> {
  const def = ENTITIES[key];
  const t: AnyTable = TABLES[key];
  const values: Record<string, unknown> = {};
  const errors: string[] = [];
  for (const f of def.fields) {
    const { value, error } = parseField(f, form.get(f.name));
    if (error) errors.push(error);
    else if (value !== undefined) values[f.name] = value;
  }
  if (errors.length) return { ok: false, error: errors.join(" ") };

  const existing = id ? await getRecord(key, id) : null;
  if (id && !existing) return { ok: false, error: "That entry no longer exists." };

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

  if (id) {
    await db.update(t).set({ ...values, updatedAt: new Date() }).where(eq(t.id, id));
    return { ok: true, id };
  }
  const [row] = await db.insert(t).values(values).returning({ id: t.id });
  return { ok: true, id: row.id as number };
}

export async function deleteRecord(key: EntityKey, id: number) {
  const def = ENTITIES[key];
  const t: AnyTable = TABLES[key];
  const existing = await getRecord(key, id);
  if (!existing) return;
  await db.delete(t).where(eq(t.id, id));
  for (const f of def.fields.filter((x) => x.type === "file")) {
    await deleteStoredFile(existing[f.name] as number | null);
  }
}

export async function refOptions() {
  const [customers, workers] = await Promise.all([
    db.select({ id: schema.customers.id, name: schema.customers.name }).from(schema.customers).orderBy(schema.customers.name),
    db.select({ id: schema.workers.id, name: schema.workers.name }).from(schema.workers).orderBy(schema.workers.name),
  ]);
  return { customers, workers };
}
