import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const SESSION_COOKIE = "ah_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET must be set (16+ characters)");
  return new TextEncoder().encode(s);
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** Signs out every other device for this user, then signs this device back in. */
export async function restartSessions(userId: number) {
  const now = new Date(Math.floor(Date.now() / 1000) * 1000); // whole seconds, like the token's issue time
  await db.update(schema.users).set({ sessionsValidAfter: now }).where(eq(schema.users.id, userId));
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
      .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name, validAfter: schema.users.sessionsValidAfter, welcomedAt: schema.users.welcomedAt })
      .from(schema.users)
      .where(eq(schema.users.id, uid));
    if (!user) return null;
    // A password change or reset signs out every older session.
    if (user.validAfter && (payload.iat ?? 0) * 1000 < user.validAfter.getTime()) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      welcomed: !!user.welcomedAt,
      // Set the first time someone picks a password themselves, so empty means it was given to them.
      choseOwnPassword: !!user.validAfter,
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
