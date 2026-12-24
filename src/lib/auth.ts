import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { createHash } from "node:crypto";
import { db, schema } from "@/db";
import { cookieOptions, trustedDevice } from "./two-step";

export const SESSION_COOKIE = "ah_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const SHORT_AGE = 60 * 60 * 24; // 1 day

export function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET must be set (16+ characters)");
  return new TextEncoder().encode(s);
}

/**
 * Signs this device in without any more questions. Sign-in, password reset and recovery must go through
 * `signIn` instead, which asks for the code when one is needed.
 */
export async function createSession(userId: number) {
  const [user] = await db.select({ totp: schema.users.totpSecret }).from(schema.users).where(eq(schema.users.id, userId));
  const device = user?.totp ? await trustedDevice(userId) : null;
  // With two-step sign-in on, a device that isn't remembered (a borrowed one) is only signed in for a day at most.
  const short = !!user?.totp && !device;
  const age = short ? SHORT_AGE : MAX_AGE;
  const token = await new SignJWT(device ? { uid: userId, did: device } : { uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${age}s`)
    .sign(secretKey());
  (await cookies()).set(SESSION_COOKIE, token, {
    ...cookieOptions,
    maxAge: short ? undefined : MAX_AGE, // no age: gone when the browser closes
  });
}

// ---------- the code step ----------

const PENDING_COOKIE = "ah_code_step";
const PENDING_MINUTES = 10;
/** Signed with its own key, so a half-finished sign-in can never pass as a session. */
const pendingKey = () => createHash("sha256").update("code-step:").update(secretKey()).digest();

/**
 * Finishes a sign-in once the password (or a reset link or recovery code) was right.
 * Returns the page to open: `next`, or the code page when this device is new and two-step sign-in is on.
 */
export async function signIn(userId: number, next = "/") {
  const [user] = await db.select({ totp: schema.users.totpSecret }).from(schema.users).where(eq(schema.users.id, userId));
  const device = user?.totp ? await trustedDevice(userId) : null;
  if (user?.totp && !device) {
    const token = await new SignJWT({ uid: userId, next }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${PENDING_MINUTES}m`).sign(pendingKey());
    (await cookies()).set(PENDING_COOKIE, token, { ...cookieOptions, maxAge: PENDING_MINUTES * 60 });
    return "/login/code";
  }
  if (device) await db.update(schema.trustedDevices).set({ lastSignIn: new Date() }).where(eq(schema.trustedDevices.id, device));
  await createSession(userId);
  return next;
}

/** Who is on the code page: their password was right in the last 10 minutes. */
export async function pendingSignIn() {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, pendingKey());
    const [user] = await db
      .select({ id: schema.users.id, validAfter: schema.users.sessionsValidAfter })
      .from(schema.users)
      .where(eq(schema.users.id, Number(payload.uid)));
    if (!user || (user.validAfter && (payload.iat ?? 0) * 1000 < user.validAfter.getTime())) return null;
    return { userId: user.id, next: String(payload.next ?? "/") };
  } catch {
    return null;
  }
}

export async function clearPendingSignIn() {
  (await cookies()).delete(PENDING_COOKIE);
}

/** Every session of this user stops working, on every device. */
export async function endSessions(userId: number) {
  const now = new Date(Math.floor(Date.now() / 1000) * 1000); // whole seconds, like the token's issue time
  await db.update(schema.users).set({ sessionsValidAfter: now }).where(eq(schema.users.id, userId));
}

/** Signs out every other device for this user, then signs this device back in. */
export async function restartSessions(userId: number) {
  await endSessions(userId);
  await createSession(userId);
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const uid = Number(payload.uid);
    const [user] = await db
      .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, owner: schema.users.isOwner, validAfter: schema.users.sessionsValidAfter, welcomedAt: schema.users.welcomedAt, totp: schema.users.totpSecret })
      .from(schema.users)
      .where(eq(schema.users.id, uid));
    if (!user) return null;
    // A password change or reset signs out every older session.
    if (user.validAfter && (payload.iat ?? 0) * 1000 < user.validAfter.getTime()) return null;
    // Forgetting a device in Settings signs it out too.
    if (payload.did) {
      const [device] = await db.select({ id: schema.trustedDevices.id }).from(schema.trustedDevices).where(and(eq(schema.trustedDevices.id, Number(payload.did)), eq(schema.trustedDevices.userId, uid)));
      if (!device) return null;
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      /** Jonathan himself, not the CPA or anyone else he let in. */
      owner: user.owner,
      welcomed: !!user.welcomedAt,
      // Set the first time someone picks a password themselves, so empty means it was given to them.
      choseOwnPassword: !!user.validAfter,
      twoStep: !!user.totp,
    };
  } catch {
    return null;
  }
}

/** Use at the top of every page, route and server action. */
export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}
