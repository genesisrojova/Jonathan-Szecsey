"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { TransactionRollbackError, and, eq, gt, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { createHash, randomBytes } from "node:crypto";
import { clearPendingSignIn, createSession, destroySession, endSessions, pendingSignIn, requireUser, restartSessions, signIn } from "@/lib/auth";
import { checkCode, confirmSetup, forgetDevices, newBackupCodes, newSetup, rememberDevice, removeTwoStep } from "@/lib/two-step";
import { appUrl, emailConfigured, sendEmail } from "@/lib/mailer";
import { lastMonth, sendMonthlySummary } from "@/lib/monthly";
import { ENTITIES, isEntityKey } from "@/lib/entities";
import { saveRecord, patchRecord, deleteRecord, getRecord, type CustomerRecord } from "@/lib/records";
import { describeSettings, diff, isSection, logHistory, markSeen, periodName, type Who } from "@/lib/history";
import { fmtDate, money, todayISO } from "@/lib/format";
import { AFTER_LOGIN_COOKIE, afterLoginPath } from "@/lib/after-login";
import { THEME_COOKIE, type Theme } from "@/lib/theme";
import { parseStock, saveLowAlerts, saveStockChanges, type StockChange } from "@/lib/stock";
import { getYear } from "@/lib/reports";
import { describeSpot } from "@/lib/guide";
import { requireGuide } from "@/lib/guide-access";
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
  const jar = await cookies();
  const next = afterLoginPath(jar.get(AFTER_LOGIN_COOKIE)?.value) ?? "/";
  jar.delete(AFTER_LOGIN_COOKIE);
  redirect(await signIn(user.id, next));
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

/** History for logins and sign-in safety. Says what happened, never a password or a code. */
const logLogin = (who: Who, action: "added" | "changed" | "removed", title: string, tx: Parameters<typeof logHistory>[0] = db) =>
  logHistory(tx, who, { action, section: "settings", kind: "login", title });

const INVITE_DAYS = 7;

/**
 * "New here?" on the sign-in page. The page is public, so a new login always needs a code:
 * the very first one uses SETUP_CODE, and after that a one-time invite code made in Settings by someone already signed in.
 */
export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  const password = str(form, "password");
  const code = str(form, "code");
  if (!email.includes("@") || !name) return { error: "Enter your name and email." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users);
  const first = count === 0;
  const { invites, users } = schema;
  const openInvite = and(eq(invites.codeHash, sha256(normalizeCode(code))), isNull(invites.usedAt), gt(invites.expiresAt, new Date()));
  const allowed = first ? !!process.env.SETUP_CODE && code === process.env.SETUP_CODE : (await db.select({ id: invites.id }).from(invites).where(openInvite)).length > 0;
  if (!allowed) return { error: first ? "That setup code is wrong." : "That invite code is wrong, used or expired. Ask for a new one." };
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await db.transaction(async (tx) => {
    // Never touches a login that already exists, whatever code was typed.
    const [user] = await tx.insert(users).values({ email, name, passwordHash, isOwner: first }).onConflictDoNothing({ target: users.email }).returning({ id: users.id });
    if (!user) return { error: "That email already has a login. Sign in instead, or use Forgot your password." };
    await logLogin({ id: user.id, name, owner: first }, "added", `${name} (${email}) made a login${first ? "" : " with an invite code"}`, tx);
    if (!first) {
      const spent = await tx.update(invites).set({ usedAt: new Date(), updatedAt: new Date() }).where(openInvite).returning({ id: invites.id });
      if (!spent.length) tx.rollback();
    }
    return { id: user.id };
  }).catch((e) => {
    if (e instanceof TransactionRollbackError) return { error: "That invite code was just used. Ask for a new one." };
    throw e;
  });
  if ("error" in result) return { error: result.error };
  await restartSessions(result.id); // also marks the password as one they chose themselves
  redirect("/welcome");
}

export async function createInvite(_: FormState): Promise<FormState> {
  const me = await requireUser();
  const code = newRecoveryCode();
  await db.insert(schema.invites).values({ codeHash: sha256(normalizeCode(code)), createdBy: me.id, expiresAt: new Date(Date.now() + INVITE_DAYS * 86400000) });
  await logLogin(me, "added", "Invite code for a new login");
  return { ok: code };
}

/** Ends the first-time setup, finished or skipped. It stays open from Settings. */
export async function finishWelcome() {
  const me = await requireUser();
  await db.update(schema.users).set({ welcomedAt: new Date(), updatedAt: new Date() }).where(eq(schema.users.id, me.id));
  redirect("/");
}

export async function addUser(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const email = str(form, "email").toLowerCase();
  const name = str(form, "name");
  const password = str(form, "password");
  if (!email.includes("@") || !name) return { error: "Enter a name and an email." };
  if (password.length < 10) return { error: "Use a password of at least 10 characters." };
  // Your own password needs the current one first (changePassword), so an unlocked phone isn't enough to turn off two-step sign-in.
  if (email === me.email) return { error: "That is your own login. Use Change my password below." };
  const hash = await bcrypt.hash(password, 12);
  await db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email));
    await tx
      .insert(schema.users)
      .values({ email, name, passwordHash: hash })
      .onConflictDoUpdate({ target: schema.users.email, set: { name, passwordHash: hash, updatedAt: new Date() } });
    await logLogin(me, existing ? "changed" : "added", existing ? `New password set for ${name} (${email})` : `${name} (${email})`, tx);
  });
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
  await logLogin(me, "changed", `${me.name} changed their password`);
  await restartSessions(me.id);
  return { ok: "Password changed. Any other phone or computer signed in as you has been signed out." };
}

// ---------- forgot password ----------

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const RESET_MINUTES = 60;

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const done: FormState = { ok: "If that email has a login, a reset link is on its way. It works for 1 hour. Check your spam folder too." };
  if (!emailConfigured()) return { error: "Email links aren't set up for this app yet. Use your recovery code below." };
  const email = str(form, "email").toLowerCase();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  if (!user) return done;
  // At most 3 links an hour per login.
  const [{ recent }] = await db
    .select({ recent: sql<number>`count(*)::int` })
    .from(schema.passwordResets)
    .where(and(eq(schema.passwordResets.userId, user.id), sql`${schema.passwordResets.createdAt} > now() - interval '1 hour'`));
  if (recent >= 3) return done;
  const token = randomBytes(32).toString("base64url");
  await db.insert(schema.passwordResets).values({ userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60000) });
  const link = `${appUrl()}/reset?token=${token}`;
  const sent = await sendEmail({
    to: [user.email],
    subject: "Reset your Abundant Harvest Books password",
    text: [
      `Hi ${user.name},`,
      ``,
      `Someone asked to reset the password for ${user.email}. To choose a new one, open this link within 1 hour:`,
      link,
      ``,
      `If it wasn't you, ignore this email. Your password stays the same.`,
    ].join("\n"),
  });
  if (!sent.ok) return { error: "The reset email couldn't be sent. Try again in a few minutes, or use your recovery code." };
  return done;
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const token = str(form, "token");
  const next = str(form, "password");
  if (next.length < 10) return { error: "Use a password of at least 10 characters." };
  if (next !== str(form, "confirm")) return { error: "The two passwords don't match." };
  const [row] = token ? await db.select().from(schema.passwordResets).where(eq(schema.passwordResets.tokenHash, sha256(token))) : [];
  if (!row || row.usedAt || row.expiresAt < new Date()) return { error: "This link has expired or was already used. Ask for a new one." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 12), updatedAt: new Date() }).where(eq(schema.users.id, row.userId));
  await db.update(schema.passwordResets).set({ usedAt: new Date() }).where(eq(schema.passwordResets.userId, row.userId));
  const [user] = await db.select({ id: schema.users.id, name: schema.users.name, owner: schema.users.isOwner }).from(schema.users).where(eq(schema.users.id, row.userId));
  await logLogin(user, "changed", `${user.name} reset their password with an email link`);
  await endSessions(row.userId);
  // A new password alone doesn't get a new device in: it still needs the code.
  redirect(await signIn(row.userId));
}

// ---------- two-step sign-in ----------

/** The code page: finishes a sign-in on a new device with the authenticator app's code or a backup code. */
export async function checkSignInCode(_: FormState, form: FormData): Promise<FormState> {
  const pending = await pendingSignIn();
  if (!pending) return { error: "This took too long. Go back and sign in again." };
  const result = await checkCode(pending.userId, str(form, "code"));
  if (!result.ok) return { error: result.error };
  if (form.get("remember") === "on") await rememberDevice(pending.userId);
  await clearPendingSignIn();
  await createSession(pending.userId);
  redirect(result.backup ? "/settings?backup=1#two-step" : pending.next);
}

async function passwordIsRight(userId: number, password: string) {
  const [user] = await db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, userId));
  return !!user && (await bcrypt.compare(password, user.hash));
}

export type TwoStepState = { error?: string; setup?: { key: string; link: string; qr: string }; codes?: string[]; off?: boolean } | undefined;

/** Setup, step 1: shows the key to add to the authenticator app. Nothing changes until a code from the app is confirmed. */
export async function startTwoStep(_: TwoStepState, form: FormData): Promise<TwoStepState> {
  const me = await requireUser();
  if (!(await passwordIsRight(me.id, str(form, "password")))) return { error: "That password is wrong." };
  return { setup: await newSetup(me.id, me.email) };
}

/** Setup, step 2: a right code turns it on, or moves it to a new phone. This device is remembered and every other one is asked again. */
export async function confirmTwoStep(_: TwoStepState, form: FormData): Promise<TwoStepState> {
  const me = await requireUser();
  const error = await confirmSetup(me.id, str(form, "code"));
  if (error) return { error };
  await forgetDevices(me.id);
  await rememberDevice(me.id);
  await restartSessions(me.id);
  const codes = await newBackupCodes(me.id);
  await logLogin(me, "changed", me.twoStep ? `${me.name} moved two-step sign-in to a new phone` : `${me.name} turned on two-step sign-in`);
  revalidatePath("/", "layout");
  return { codes };
}

export async function turnOffTwoStep(_: TwoStepState, form: FormData): Promise<TwoStepState> {
  const me = await requireUser();
  if (!(await passwordIsRight(me.id, str(form, "password")))) return { error: "That password is wrong." };
  await removeTwoStep(me.id);
  await logLogin(me, "changed", `${me.name} turned off two-step sign-in`);
  await restartSessions(me.id);
  revalidatePath("/", "layout");
  return { off: true };
}

export async function replaceBackupCodes(_: TwoStepState, form: FormData): Promise<TwoStepState> {
  const me = await requireUser();
  if (!me.twoStep) return { error: "Turn on two-step sign-in first." };
  if (!(await passwordIsRight(me.id, str(form, "password")))) return { error: "That password is wrong." };
  const codes = await newBackupCodes(me.id);
  await logLogin(me, "changed", `${me.name} made new backup codes`);
  revalidatePath("/settings");
  return { codes };
}

/** Signs a remembered phone or computer out. It needs a code to come back. */
export async function forgetDevice(form: FormData) {
  const me = await requireUser();
  await forgetDevices(me.id, Number(form.get("id")));
  await logLogin(me, "removed", `${me.name} signed out a remembered phone or computer`);
  revalidatePath("/settings");
}

/** 20 letters and digits in 5 groups, like K7QF-2M9X-P4LR-W8NT-C3HV. */
function newRecoveryCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
  const bytes = randomBytes(20);
  const chars = [...bytes].map((b) => abc[b % 32]).join("");
  return chars.match(/.{4}/g)!.join("-");
}
const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export async function createRecoveryCode(_: FormState): Promise<FormState> {
  const me = await requireUser();
  const code = newRecoveryCode();
  await db.update(schema.users).set({ recoveryCodeHash: await bcrypt.hash(normalizeCode(code), 12), updatedAt: new Date() }).where(eq(schema.users.id, me.id));
  await logLogin(me, "changed", `${me.name} made a new recovery code`);
  revalidatePath("/settings");
  return { ok: code };
}

export async function recoverWithCode(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const code = normalizeCode(str(form, "code"));
  const next = str(form, "password");
  if (next.length < 10) return { error: "Use a new password of at least 10 characters." };
  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  const ok = user?.recoveryCodeHash ? await bcrypt.compare(code, user.recoveryCodeHash) : false;
  if (!user || !ok) return { error: "That email and recovery code don't match." };
  // The code works once. Make a new one in Settings afterwards.
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 12), recoveryCodeHash: null, updatedAt: new Date() }).where(eq(schema.users.id, user.id));
  await logLogin({ id: user.id, name: user.name, owner: user.isOwner }, "changed", `${user.name} reset their password with a recovery code`);
  await endSessions(user.id);
  redirect(await signIn(user.id, "/settings?recovered=1"));
}

export async function removeUser(form: FormData) {
  const me = await requireUser();
  const id = Number(form.get("id"));
  if (id === me.id) return;
  await db.transaction(async (tx) => {
    // Jonathan's login can't be removed by anyone else: his notifications go to it.
    const [gone] = await tx.delete(schema.users).where(and(eq(schema.users.id, id), eq(schema.users.isOwner, false))).returning({ name: schema.users.name, email: schema.users.email });
    if (gone) await logLogin(me, "removed", `${gone.name} (${gone.email})`, tx);
  });
  revalidatePath("/settings");
}

// ---------- records ----------

export async function saveEntity(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const key = str(form, "__entity");
  if (!isEntityKey(key)) return { error: "Unknown record type." };
  const idRaw = str(form, "__id");
  const id = idRaw ? Number(idRaw) : null;
  const result = await saveRecord(key, id, form, me);
  if (!result.ok) return { error: result.error };
  const def = ENTITIES[key];
  if (def.yearField) await showYearOf(str(form, def.yearField));
  revalidatePath("/", "layout");
  const back = str(form, "__back");
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : def.listPath);
}

/** The customer part of the sale form: adds a new customer, or saves changes to the one picked, and hands back the saved details. */
export async function saveCustomerFromSale(id: number | null, form: FormData): Promise<{ error: string } | CustomerRecord> {
  const me = await requireUser();
  const name = str(form, "name");
  if (name && !id) {
    const [same] = await db.select({ name: schema.customers.name }).from(schema.customers).where(sql`lower(trim(${schema.customers.name})) = ${name.toLowerCase()}`);
    if (same) return { error: `${same.name} is already on your customer list. Pick them from the list instead.` };
  }
  const result = await saveRecord("customers", id, form, me);
  if (!result.ok) return { error: result.error };
  revalidatePath("/customers");
  return (await getRecord("customers", result.id)) as CustomerRecord;
}

/** The Update stock page: harvests added, a new count, or when to be told an item is low, for as many items as were filled in. */
export async function saveStock(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const mode = str(form, "mode");
  const kind = mode === "added" ? "added" : "count";
  const items = await db.select({ id: schema.prices.id, item: schema.prices.item }).from(schema.prices);
  const changes: StockChange[] = [];
  const errors: string[] = [];
  for (const { id, item } of items) {
    const { qty, error } = parseStock(form.get(`q-${id}`), item);
    if (error) errors.push(error);
    else if (qty != null && (kind === "count" || qty > 0)) changes.push({ priceId: id, kind, qty });
  }
  if (errors.length) return { error: errors.join(" ") };
  if (!changes.length) return { error: "Type how many next to at least one item." };
  if (mode === "low") await saveLowAlerts(changes.map((c) => ({ priceId: c.priceId, qty: c.qty! })), me);
  else await saveStockChanges(changes, me);
  revalidatePath("/", "layout");
  redirect("/prices");
}

export async function deleteEntity(form: FormData) {
  const me = await requireUser();
  const key = str(form, "__entity");
  if (!isEntityKey(key)) return;
  await deleteRecord(key, Number(form.get("__id")), me);
  revalidatePath("/", "layout");
  redirect(ENTITIES[key].listPath);
}

export async function markPaid(form: FormData) {
  const me = await requireUser();
  await patchRecord("sales", Number(form.get("id")), { datePaid: todayISO() }, me);
  revalidatePath("/", "layout");
}

export async function setDeadlineStatus(form: FormData) {
  const me = await requireUser();
  const status = str(form, "status");
  if (!DEADLINE_STATUS.includes(status)) return;
  await patchRecord("deadlines", Number(form.get("id")), { status, doneOn: status === "Done" ? todayISO() : null }, me);
  revalidatePath("/", "layout");
}

export async function setChecklistStatus(form: FormData) {
  const me = await requireUser();
  const id = Number(form.get("id"));
  const status = str(form, "status");
  if (!CHECKLIST_STATUS.includes(status)) return;
  await db.transaction(async (tx) => {
    const [old] = await tx.select().from(schema.cpaChecklist).where(eq(schema.cpaChecklist.id, id)).for("update");
    if (!old || old.status === status) return;
    await tx.update(schema.cpaChecklist).set({ status, updatedAt: new Date() }).where(eq(schema.cpaChecklist.id, id));
    await logHistory(tx, me, { action: "changed", section: "cpa", kind: "checklist item", title: `${old.item} (${old.year})`, details: [{ label: "Status", from: old.status, to: status }] });
  });
  revalidatePath("/cpa");
}

export async function saveSalesTaxFiling(form: FormData) {
  const me = await requireUser();
  const year = Number(form.get("year"));
  const period = str(form, "period");
  if (!Number.isInteger(year) || !/^(0[1-9]|1[0-2]|Q[1-4]|Y)$/.test(period)) return;
  const filedOn = str(form, "filedOn") || null;
  const paidRaw = str(form, "paid").replace(/[$,]/g, "");
  const paidNumber = paidRaw ? Number(paidRaw) : null;
  const paid = Number.isFinite(paidNumber) ? paidNumber : null;
  const confirmation = str(form, "confirmation") || null;
  const describeFiling = (f?: { filedOn: string | null; paid: number | null; confirmation: string | null }) => [
    { label: "Filed on", text: fmtDate(f?.filedOn) || null, raw: f?.filedOn ?? "" },
    { label: "Paid", text: money(f?.paid) || null, raw: f?.paid == null ? "" : f.paid.toFixed(2) },
    { label: "Confirmation number", text: f?.confirmation ?? null, raw: f?.confirmation ?? "" },
  ];
  await db.transaction(async (tx) => {
    const { salesTaxFilings: t } = schema;
    const [old] = await tx.select().from(t).where(and(eq(t.year, year), eq(t.period, period)));
    const values = { filedOn, paid, confirmation };
    const details = diff(describeFiling(old), describeFiling(values));
    if (!details.length) return;
    await tx.insert(t).values({ year, period, ...values }).onConflictDoUpdate({ target: [t.year, t.period], set: { ...values, updatedAt: new Date() } });
    await logHistory(tx, me, { action: old ? "changed" : "added", section: "salesTax", kind: "sales tax return", title: periodName(year, period), details });
  });
  revalidatePath("/sales-tax");
}

// ---------- settings ----------

const SETTINGS_TEXT = [
  "ein", "address", "phone", "email", "salesTaxNumber", "gateCardNumber", "bankName",
  "checkingLast4", "cardLast4", "paymentApps", "cpaName", "cpaFirm", "cpaPhone", "cpaEmail", "cpaContactOk", "pastPenalties", "bookkeeperEmail",
] as const;

/** Saves the settings that were on the form and leaves the rest alone, so any page can show just the ones it needs. */
export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const values: Record<string, unknown> = {};
  for (const k of SETTINGS_TEXT) if (form.has(k)) values[k] = str(form, k) || null;
  for (const k of ["checkingLast4", "cardLast4"] as const) {
    const v = values[k] as string | null | undefined;
    if (v && !/^\d{4}$/.test(v)) return { error: "Bank and card numbers: enter the last 4 digits only." };
  }
  for (const k of ["formedOn", "gateCardExpires"] as const) if (form.has(k)) values[k] = str(form, k) || null;
  if (form.has("__monthlyEmail")) values.monthlyEmailAuto = form.get("monthlyEmailAuto") === "on";
  if (form.has("salesTaxFrequency")) {
    const freq = str(form, "salesTaxFrequency");
    values.salesTaxFrequency = SALES_TAX_FREQUENCY.includes(freq) ? freq : "Not registered";
  }
  if (form.has("taxYear")) {
    const year = Number(str(form, "taxYear"));
    if (!Number.isInteger(year) || year < 2020 || year > 2100) return { error: "Tax year must be a year like 2027." };
    values.taxYear = year;
  }
  const nums: [string, string, number, number][] = [
    ["threshold1099", "1099 threshold", 0, 100000],
    ["seTaxRate", "Self-employment tax rate", 0, 1],
    ["federalRate", "Federal income tax rate", 0, 1],
    ["stateRate", "Georgia income tax rate", 0, 1],
  ];
  for (const [k, label, min, max] of nums) {
    if (!form.has(k)) continue;
    let n = Number(str(form, k).replace(/[$,%]/g, ""));
    if (k !== "threshold1099" && n > 1) n = n / 100; // typed as a percent
    if (!Number.isFinite(n) || n < min || n > max) return { error: `${label} doesn't look right.` };
    values[k] = n;
  }
  await db.transaction(async (tx) => {
    const { businessInfo: t } = schema;
    const [old] = await tx.select().from(t).where(eq(t.id, 1)).for("update");
    const [now] = await tx.update(t).set({ ...values, updatedAt: new Date() }).where(eq(t.id, 1)).returning();
    if (!old) return;
    const details = diff(describeSettings(old), describeSettings(now));
    const from = str(form, "__section");
    if (details.length) await logHistory(tx, me, { action: "changed", section: isSection(from) ? from : "settings", kind: "setting", title: details.length === 1 ? details[0].label : "Business info and settings", details });
  });
  revalidatePath("/", "layout");
  const next = str(form, "__next");
  if (next.startsWith("/welcome?")) redirect(next);
  return { ok: "Saved." };
}

export async function addMileageRate(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const startsOn = str(form, "startsOn");
  const rate = Number(str(form, "rate").replace(/[$,]/g, ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)) return { error: "Pick the date the rate starts." };
  if (!Number.isFinite(rate) || rate <= 0 || rate > 5) return { error: "Enter the rate in dollars per mile, like 0.725." };
  await db.transaction(async (tx) => {
    await tx.insert(schema.mileageRates).values({ startsOn, ratePerMile: rate, source: str(form, "source") || null });
    await logHistory(tx, me, { action: "added", section: "mileage", kind: "IRS mileage rate", title: `$${rate} a mile from ${fmtDate(startsOn)}` });
  });
  revalidatePath("/", "layout");
  return { ok: "Rate added." };
}

export async function deleteMileageRate(form: FormData) {
  const me = await requireUser();
  await db.transaction(async (tx) => {
    const [gone] = await tx.delete(schema.mileageRates).where(eq(schema.mileageRates.id, Number(form.get("id")))).returning();
    if (gone) await logHistory(tx, me, { action: "removed", section: "mileage", kind: "IRS mileage rate", title: `$${gone.ratePerMile} a mile from ${fmtDate(gone.startsOn)}` });
  });
  revalidatePath("/", "layout");
}

export async function setTheme(theme: Theme) {
  (await cookies()).set(THEME_COOKIE, theme === "dark" ? "dark" : "light", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

async function rememberYear(y: number) {
  if (Number.isInteger(y) && y > 2000 && y < 2100) {
    (await cookies()).set("ah_year", String(y), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
}

/** Switches the app to the year of an entry that was just saved, so it never seems to vanish. */
async function showYearOf(date: string) {
  const y = Number(date.slice(0, 4));
  if (y !== (await getYear())) await rememberYear(y);
}

export async function setViewYear(form: FormData) {
  await requireUser();
  await rememberYear(Number(form.get("year")));
  revalidatePath("/", "layout");
}

export async function startChecklistForYear(form: FormData) {
  const me = await requireUser();
  const year = Number(form.get("year"));
  const existing = await db.select().from(schema.cpaChecklist).where(eq(schema.cpaChecklist.year, year));
  if (existing.length) return;
  const template = await db.select().from(schema.cpaChecklist).where(and(eq(schema.cpaChecklist.year, 2027)));
  const items = template.length ? template.map((t) => t.item) : ["Bank statements, Jan-Dec", "Business card statements, Jan-Dec"];
  await db.insert(schema.cpaChecklist).values(items.map((item, i) => ({ year, item, sortOrder: i })));
  await logHistory(db, me, { action: "added", section: "cpa", kind: "checklist", title: `CPA checklist for ${year}` });
  revalidatePath("/cpa");
}

export async function sendLastMonthNow(_: FormState): Promise<FormState> {
  const me = await requireUser();
  const { year, month } = lastMonth();
  const r = await sendMonthlySummary(year, month, me);
  if (!r.ok) return { error: r.error };
  revalidatePath("/settings");
  return { ok: `Sent to ${r.to.join(", ")}.` };
}

// ---------- notifications about other people's changes ----------

/** Jonathan has read these changes. They leave his notifications and stay in the history. */
export async function markChangesSeen(form: FormData) {
  const me = await requireUser();
  if (!me.owner) return;
  const upTo = Number(form.get("upTo"));
  if (!Number.isInteger(upTo) || upTo < 1) return;
  await markSeen(upTo);
  revalidatePath("/", "layout");
}

// ---------- the playbook web page (/guide) ----------
// Comments aren't farm records, so they stay out of History and the change alerts.

const COMMENT_MAX = 2000;

const fraction = (form: FormData, key: string) => {
  const n = Number(form.get(key));
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
};

export async function addGuideComment(_: FormState, form: FormData): Promise<FormState> {
  const { user } = await requireGuide();
  const body = str(form, "body");
  if (!body) return { error: "Write your comment first." };
  if (body.length > COMMENT_MAX) return { error: `Keep it under ${COMMENT_MAX.toLocaleString("en-US")} characters, or send it in two parts.` };
  const spot = str(form, "spot") || null;
  if (!describeSpot(spot)) return { error: "That spot isn't on the page anymore. Reload the page and try again." };
  await db.insert(schema.guideComments).values({
    body,
    spot,
    x: spot ? fraction(form, "x") : null,
    y: spot ? fraction(form, "y") : null,
    userId: user.id,
    userName: user.name,
  });
  revalidatePath("/guide", "layout");
  return { ok: "Comment saved." };
}

export async function setGuideCommentDone(form: FormData) {
  await requireGuide();
  await db.update(schema.guideComments).set({ doneAt: form.get("done") ? new Date() : null, updatedAt: new Date() }).where(eq(schema.guideComments.id, Number(form.get("id"))));
  revalidatePath("/guide", "layout");
}

/** People can delete only what they wrote themselves. */
export async function deleteGuideComment(form: FormData) {
  const { user } = await requireGuide();
  await db.delete(schema.guideComments).where(and(eq(schema.guideComments.id, Number(form.get("id"))), eq(schema.guideComments.userId, user.id)));
  revalidatePath("/guide", "layout");
}

const endGuideLinks = (tx: Pick<typeof db, "update">) =>
  tx.update(schema.guideLinks).set({ endedAt: new Date(), updatedAt: new Date() }).where(isNull(schema.guideLinks.endedAt));

/** Makes Jonathan's link to /guide. His days start when he first opens it, and any earlier link stops. He can't make one himself. */
export async function createGuideLink() {
  const { user } = await requireGuide();
  if (user.owner) return;
  await db.transaction(async (tx) => {
    await endGuideLinks(tx);
    await tx.insert(schema.guideLinks).values({
      token: randomBytes(24).toString("base64url"),
      createdBy: user.id,
    });
  });
  revalidatePath("/guide", "layout");
}

export async function endGuideLink() {
  const { user } = await requireGuide();
  if (user.owner) return;
  await endGuideLinks(db);
  revalidatePath("/guide", "layout");
}
