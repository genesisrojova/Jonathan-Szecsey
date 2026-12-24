import "server-only";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { requireUser } from "./auth";

/** Set in app_flags once the playbook web page is ready for Jonathan. */
export const GUIDE_OPEN = "guide_open_for_owner";

/** Use at the top of everything under /guide. It needs a sign-in, and Jonathan's own login gets in only once the page is opened to him. */
export async function requireGuide() {
  const user = await requireUser();
  const [flag] = await db.select({ value: schema.flags.value }).from(schema.flags).where(eq(schema.flags.key, GUIDE_OPEN));
  const open = !!flag?.value;
  if (user.owner && !open) notFound();
  return { user, open };
}
