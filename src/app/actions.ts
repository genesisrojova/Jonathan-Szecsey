"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { createSession, destroySession, requireUser } from "@/lib/auth";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { saveRecord, deleteRecord } from "@/lib/records";
import { todayISO } from "@/lib/format";
import { CHECKLIST_STATUS, DEADLINE_STATUS, SALES_TAX_FREQUENCY } from "@/lib/constants";

export type FormState = { error?: string; ok?: string } | undefined;

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};

// ---------- sign in ----------

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const password = str(form, "password");
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!user || !ok) return { error: "That email and password don't match." };
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function setupFirstUser(_: FormState, form: FormData): Promise<FormState> {
  const code = process.env.SETUP_CODE;
  if (!code) return { error: "Setup is turned off. Set SETUP_CODE to turn it on." };
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users);
  if (count > 0) return { error: "Setup is already done. Sign in instead." };
  if (str(form, "code") !== code) return { error: "That setup code is wrong." };
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  const password = str(form, "password");
  if (!email.includes("@") || !name) return { error: "Enter a name and an email." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const [user] = await db
    .insert(schema.users)
    .values({ email, name, passwordHash: await bcrypt.hash(password, 12) })
    .returning();
  await createSession(user.id);
  redirect("/settings");
}

export async function addUser(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  const password = str(form, "password");
  if (!email.includes("@") || !name) return { error: "Enter a name and an email." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const hash = await bcrypt.hash(password, 12);
  await db
    .insert(schema.users)
    .values({ email, name, passwordHash: hash })
    .onConflictDoUpdate({ target: schema.users.email, set: { name, passwordHash: hash, updatedAt: new Date() } });
  revalidatePath("/settings");
  return { ok: `${name} can now sign in with ${email}.` };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const current = str(form, "current");
  const next = str(form, "next");
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, me.id));
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Your current password is wrong." };
  if (next.length < 10) return { error: "Use a new password of at least 10 characters." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 12), updatedAt: new Date() }).where(eq(schema.users.id, me.id));
  return { ok: "Password changed." };
}

export async function removeUser(form: FormData) {
  const me = await requireUser();
  const id = Number(form.get("id"));
  if (id === me.id) return;
  await db.delete(schema.users).where(eq(schema.users.id, id));
  revalidatePath("/settings");
}

// ---------- records ----------

export async function saveEntity(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const key = str(form, "__entity");
  if (!isEntityKey(key)) return { error: "Unknown record type." };
  const idRaw = str(form, "__id");
  const id = idRaw ? Number(idRaw) : null;
  const result = await saveRecord(key, id, form);
  if (!result.ok) return { error: result.error };
  const def = ENTITIES[key];
  revalidatePath("/", "layout");
  const back = str(form, "__back");
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : def.listPath);
}

export async function deleteEntity(form: FormData) {
  await requireUser();
  const key = str(form, "__entity");
  if (!isEntityKey(key)) return;
  await deleteRecord(key, Number(form.get("__id")));
  revalidatePath("/", "layout");
  redirect(ENTITIES[key].listPath);
}

export async function markPaid(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  await db.update(schema.sales).set({ datePaid: todayISO(), updatedAt: new Date() }).where(eq(schema.sales.id, id));
  revalidatePath("/", "layout");
}

export async function setDeadlineStatus(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  const status = str(form, "status");
  if (!DEADLINE_STATUS.includes(status)) return;
  await db
    .update(schema.deadlines)
    .set({ status, doneOn: status === "Done" ? todayISO() : null, updatedAt: new Date() })
    .where(eq(schema.deadlines.id, id));
  revalidatePath("/", "layout");
}

export async function setChecklistStatus(form: FormData) {
  await requireUser();
  const id = Number(form.get("id"));
  const status = str(form, "status");
  if (!CHECKLIST_STATUS.includes(status)) return;
  await db.update(schema.cpaChecklist).set({ status, updatedAt: new Date() }).where(eq(schema.cpaChecklist.id, id));
  revalidatePath("/cpa");
}

export async function saveSalesTaxFiling(form: FormData) {
  await requireUser();
  const year = Number(form.get("year"));
  const period = str(form, "period");
  if (!Number.isInteger(year) || !/^(0[1-9]|1[0-2]|Q[1-4]|Y)$/.test(period)) return;
  const filedOn = str(form, "filedOn") || null;
  const paidRaw = str(form, "paid").replace(/[$,]/g, "");
  const paid = paidRaw ? Number(paidRaw) : null;
  const confirmation = str(form, "confirmation") || null;
  await db
    .insert(schema.salesTaxFilings)
    .values({ year, period, filedOn, paid: Number.isFinite(paid) ? paid : null, confirmation })
    .onConflictDoUpdate({
      target: [schema.salesTaxFilings.year, schema.salesTaxFilings.period],
      set: { filedOn, paid: Number.isFinite(paid) ? paid : null, confirmation, updatedAt: new Date() },
    });
  revalidatePath("/sales-tax");
}

// ---------- settings ----------

const SETTINGS_TEXT = [
  "legalName", "ein", "address", "phone", "email", "salesTaxNumber", "gateCardNumber", "bankName",
  "checkingLast4", "cardLast4", "paymentApps", "cpaName", "cpaFirm", "cpaPhone", "cpaEmail", "cpaContactOk", "pastPenalties", "bookkeeperEmail",
] as const;

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const values: Record<string, unknown> = {};
  for (const k of SETTINGS_TEXT) values[k] = str(form, k) || null;
  for (const k of ["checkingLast4", "cardLast4"] as const) {
    const v = values[k] as string | null;
    if (v && !/^\d{4}$/.test(v)) return { error: "Bank and card numbers: enter the last 4 digits only." };
  }
  for (const k of ["formedOn", "gateCardExpires"] as const) values[k] = str(form, k) || null;
  const freq = str(form, "salesTaxFrequency");
  values.salesTaxFrequency = SALES_TAX_FREQUENCY.includes(freq) ? freq : "Not registered";
  const year = Number(str(form, "taxYear"));
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return { error: "Tax year must be a year like 2027." };
  values.taxYear = year;
  const nums: [string, string, number, number][] = [
    ["threshold1099", "1099 threshold", 0, 100000],
    ["seTaxRate", "Self-employment tax rate", 0, 1],
    ["federalRate", "Federal income tax rate", 0, 1],
    ["stateRate", "Georgia income tax rate", 0, 1],
  ];
  for (const [k, label, min, max] of nums) {
    let n = Number(str(form, k).replace(/[$,%]/g, ""));
    if (k !== "threshold1099" && n > 1) n = n / 100; // typed as a percent
    if (!Number.isFinite(n) || n < min || n > max) return { error: `${label} doesn't look right.` };
    values[k] = n;
  }
  await db.update(schema.businessInfo).set({ ...values, updatedAt: new Date() }).where(eq(schema.businessInfo.id, 1));
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function addMileageRate(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const startsOn = str(form, "startsOn");
  const rate = Number(str(form, "rate").replace(/[$,]/g, ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { error: "Pick the date the rate starts." };
  if (!Number.isFinite(rate) || rate <= 0 || rate > 5) return { error: "Enter the rate in dollars per mile, like 0.725." };
  await db.insert(schema.mileageRates).values({ startsOn, ratePerMile: rate, source: str(form, "source") || null });
  revalidatePath("/", "layout");
  return { ok: "Rate added." };
}

export async function deleteMileageRate(form: FormData) {
  await requireUser();
  await db.delete(schema.mileageRates).where(eq(schema.mileageRates.id, Number(form.get("id"))));
  revalidatePath("/", "layout");
}

export async function setViewYear(form: FormData) {
  await requireUser();
  const y = Number(form.get("year"));
  if (Number.isInteger(y) && y > 2000 && y < 2100) {
    (await cookies()).set("ah_year", String(y), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
  revalidatePath("/", "layout");
}

export async function startChecklistForYear(form: FormData) {
  await requireUser();
  const year = Number(form.get("year"));
  const existing = await db.select().from(schema.cpaChecklist).where(eq(schema.cpaChecklist.year, year));
  if (existing.length) return;
  const template = await db.select().from(schema.cpaChecklist).where(and(eq(schema.cpaChecklist.year, 2027)));
  const items = template.length ? template.map((t) => t.item) : ["Bank statements, Jan-Dec", "Business card statements, Jan-Dec"];
  await db.insert(schema.cpaChecklist).values(items.map((item, i) => ({ year, item, sortOrder: i })));
  revalidatePath("/cpa");
}
