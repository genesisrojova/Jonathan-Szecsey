import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { and, desc, eq, gt, isNull, lt, lte, or, sql } from "drizzle-orm";
import QRCode from "qrcode";
import { db, schema } from "@/db";

/**
 * Two-step sign-in: a new phone or computer needs a 6-digit code from an authenticator app (RFC 6238) as well as the password.
 * Devices that gave a code once are remembered for a year. Backup codes get someone in without their phone.
 */

const { users, trustedDevices, backupCodes } = schema;
const APP_NAME = "Abundant Harvest";
const DEVICE_DAYS = 365;
const BACKUP_COUNT = 8;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const SETUP_MINUTES = 60;

export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" } as const;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// ---------- the authenticator key ----------

// Encrypted with a key made from AUTH_SECRET, so a copy of the database alone can't make codes.
function encryptionKey() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET must be set");
  return createHash("sha256").update(`two-step:${s}`).digest();
}

function encrypt(plain: Buffer) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

/** Empty when AUTH_SECRET has changed since. No code matches then, and backup codes still work. */
function decrypt(stored: string) {
  try {
    const raw = Buffer.from(stored, "base64");
    const d = createDecipheriv("aes-256-gcm", encryptionKey(), raw.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]);
  } catch {
    console.error("two-step: the saved key can't be read. Was AUTH_SECRET changed?");
    return null;
  }
}

function base32(bytes: Buffer) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((x) => abc[parseInt(x.padEnd(5, "0"), 2)]).join("");
}

function codeAt(secret: Buffer, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", secret).update(counter).digest();
  const at = h[h.length - 1] & 15;
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The 30-second step a code belongs to, or null. One step either side is allowed, for phone clocks that are a little off. */
function matchStep(stored: string, code: string) {
  const secret = decrypt(stored);
  if (!secret || !/^\d{6}$/.test(code)) return null;
  const now = Math.floor(Date.now() / 30000);
  return [now, now - 1, now + 1].find((s) => timingSafeEqual(Buffer.from(codeAt(secret, s)), Buffer.from(code))) ?? null;
}

// ---------- turning it on and off ----------

/** Makes a key and what's needed to add it to an app. Asking again within the hour shows the same key, so a reload doesn't leave a dead entry in the app. */
export async function newSetup(userId: number, email: string) {
  const [row] = await db.select({ pending: users.totpPending, at: users.totpPendingAt }).from(users).where(eq(users.id, userId));
  const fresh = row?.pending && row.at && row.at.getTime() > Date.now() - SETUP_MINUTES * 60000;
  let secret = fresh ? decrypt(row.pending!) : null;
  if (!secret) {
    secret = randomBytes(20);
    await db.update(users).set({ totpPending: encrypt(secret), totpPendingAt: new Date() }).where(eq(users.id, userId));
  }
  const key = base32(secret);
  const link = `otpauth://totp/${encodeURIComponent(APP_NAME)}:${encodeURIComponent(email)}?secret=${key}&issuer=${encodeURIComponent(APP_NAME)}`;
  return { key: key.match(/.{4}/g)!.join(" "), link, qr: await QRCode.toDataURL(link, { margin: 2, width: 400 }) };
}

/** Turns it on with the key from newSetup, once a code proves the app has it. Returns what went wrong, if anything. */
export async function confirmSetup(userId: number, typed: string) {
  const [row] = await db.select({ pending: users.totpPending, at: users.totpPendingAt }).from(users).where(eq(users.id, userId));
  if (!row?.pending || !row.at || row.at.getTime() < Date.now() - SETUP_MINUTES * 60000) return "This took too long. Start the setup again.";
  const step = matchStep(row.pending, typed.replace(/\s/g, ""));
  if (step == null) return "That code isn't right. Check the newest code in your authenticator app and type it again.";
  await db
    .update(users)
    .set({ totpSecret: row.pending, totpPending: null, totpPendingAt: null, totpLastStep: step, codeFails: 0, codeLockedUntil: null, updatedAt: new Date() })
    .where(eq(users.id, userId));
  return null;
}

export async function removeTwoStep(userId: number) {
  await db.transaction(async (tx) => {
    await tx.update(users).set({ totpSecret: null, totpPending: null, totpPendingAt: null, totpLastStep: null, codeFails: 0, codeLockedUntil: null, updatedAt: new Date() }).where(eq(users.id, userId));
    await tx.delete(backupCodes).where(eq(backupCodes.userId, userId));
    await tx.delete(trustedDevices).where(eq(trustedDevices.userId, userId));
  });
}

/** Replaces all backup codes. The codes are only ever returned here. */
export async function newBackupCodes(userId: number) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I
  const codes = Array.from({ length: BACKUP_COUNT }, () => [...randomBytes(12)].map((b) => abc[b % 32]).join(""));
  await db.transaction(async (tx) => {
    await tx.delete(backupCodes).where(eq(backupCodes.userId, userId));
    await tx.insert(backupCodes).values(codes.map((c) => ({ userId, codeHash: sha256(c) })));
  });
  return codes.map((c) => c.match(/.{4}/g)!.join("-"));
}

// ---------- checking a code at sign-in ----------

/** Accepts the app's 6 digits or a backup code. Five wrong codes in a row pause it for 15 minutes. */
export async function checkCode(userId: number, typed: string): Promise<{ ok: true; backup: boolean } | { ok: false; error: string }> {
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return { ok: false, error: "Type the 6-digit code." };
  const now = new Date();
  // The try is counted before it is checked, so many tries at the same moment can't slip past the limit.
  const [user] = await db
    .update(users)
    .set({
      codeFails: sql`case when ${users.codeLockedUntil} is null then ${users.codeFails} + 1 else 1 end`,
      codeLockedUntil: sql`case when ${users.codeLockedUntil} is null and ${users.codeFails} + 1 >= ${MAX_FAILS} then ${new Date(now.getTime() + LOCK_MINUTES * 60000).toISOString()}::timestamptz end`,
    })
    .where(and(eq(users.id, userId), or(isNull(users.codeLockedUntil), lte(users.codeLockedUntil, now))))
    .returning({ secret: users.totpSecret, locked: users.codeLockedUntil });
  if (!user) return { ok: false, error: `Too many wrong codes. Wait ${LOCK_MINUTES} minutes, then try again.` };

  const clear = { codeFails: 0, codeLockedUntil: null };
  if (code.length === 6) {
    const step = user.secret ? matchStep(user.secret, code) : null;
    if (step != null) {
      const [used] = await db
        .update(users)
        .set({ totpLastStep: step, ...clear })
        .where(and(eq(users.id, userId), or(isNull(users.totpLastStep), lt(users.totpLastStep, step))))
        .returning({ id: users.id });
      if (used) return { ok: true, backup: false };
      return { ok: false, error: "That code was already used. Wait for the next one in your app, up to 30 seconds." };
    }
  } else {
    const [used] = await db
      .update(backupCodes)
      .set({ usedAt: now })
      .where(and(eq(backupCodes.userId, userId), eq(backupCodes.codeHash, sha256(code)), isNull(backupCodes.usedAt)))
      .returning({ id: backupCodes.id });
    if (used) {
      await db.update(users).set(clear).where(eq(users.id, userId));
      return { ok: true, backup: true };
    }
  }
  if (user.locked) return { ok: false, error: `Too many wrong codes. Wait ${LOCK_MINUTES} minutes, then try again.` };
  return { ok: false, error: code.length === 6 ? "That code isn't right. Type the newest one from your authenticator app." : "That code isn't right, or it was already used." };
}

// ---------- remembered devices ----------

// One cookie per login, so two people can share a computer.
const deviceCookie = (userId: number) => `ah_device_${userId}`;

/** The id of this phone or computer if it is remembered for this login. */
export async function trustedDevice(userId: number) {
  const token = (await cookies()).get(deviceCookie(userId))?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: trustedDevices.id })
    .from(trustedDevices)
    .where(and(eq(trustedDevices.userId, userId), eq(trustedDevices.tokenHash, sha256(token)), gt(trustedDevices.expiresAt, new Date())));
  return row?.id ?? null;
}

export async function rememberDevice(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(trustedDevices).values({
    userId,
    tokenHash: sha256(token),
    label: deviceName((await headers()).get("user-agent") ?? ""),
    expiresAt: new Date(Date.now() + DEVICE_DAYS * 86400000),
  });
  (await cookies()).set(deviceCookie(userId), token, { ...cookieOptions, maxAge: DEVICE_DAYS * 86400 });
}

/** One device, or all of them. */
export async function forgetDevices(userId: number, id?: number) {
  await db.delete(trustedDevices).where(and(eq(trustedDevices.userId, userId), id === undefined ? undefined : eq(trustedDevices.id, id)));
}

function deviceName(ua: string) {
  const kind = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android phone" : /Windows/.test(ua) ? "Windows computer" : /Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : "Computer";
  const browser = /Edg/.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : null;
  return browser ? `${kind}, ${browser}` : kind;
}

/** What Settings shows. */
export async function twoStepStatus(userId: number) {
  const [here, devices, [codes]] = await Promise.all([
    trustedDevice(userId),
    db
      .select({ id: trustedDevices.id, label: trustedDevices.label, lastSignIn: trustedDevices.lastSignIn })
      .from(trustedDevices)
      .where(and(eq(trustedDevices.userId, userId), gt(trustedDevices.expiresAt, new Date())))
      .orderBy(desc(trustedDevices.lastSignIn)),
    db.select({ left: sql<number>`count(*)::int` }).from(backupCodes).where(and(eq(backupCodes.userId, userId), isNull(backupCodes.usedAt))),
  ]);
  return { devices: devices.map((d) => ({ ...d, here: d.id === here })), codesLeft: codes.left };
}
