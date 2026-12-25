import "server-only";
import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireUser } from "./auth";

/** How long Jonathan's link works after he first opens it. */
export const GUIDE_LINK_DAYS = 3;

/** The link that works right now, if there is one. */
export async function workingGuideLink() {
  const { guideLinks } = schema;
  const [link] = await db
    .select({ id: guideLinks.id, token: guideLinks.token, expiresAt: guideLinks.expiresAt })
    .from(guideLinks)
    .where(and(isNull(guideLinks.endedAt), or(isNull(guideLinks.expiresAt), gt(guideLinks.expiresAt, new Date()))))
    .orderBy(desc(guideLinks.id))
    .limit(1);
  return link ?? null;
}

/** Starts Jonathan's days the first time he opens the link. Later visits don't start them again. */
export async function startGuideLink(id: number) {
  const { guideLinks } = schema;
  await db
    .update(guideLinks)
    .set({ expiresAt: new Date(Date.now() + GUIDE_LINK_DAYS * 86400000), updatedAt: new Date() })
    .where(and(eq(guideLinks.id, id), isNull(guideLinks.expiresAt)));
}

/** Use at the top of everything under /guide. It needs a sign-in, and Jonathan's own login gets in only after opening his link, until its days are over. */
export async function requireGuide() {
  const user = await requireUser();
  const link = await workingGuideLink();
  if (user.owner && !link?.expiresAt) redirect("/guide/closed");
  return { user, link };
}
