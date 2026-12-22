import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { SetupForm } from "@/components/AuthForms";

export const metadata = { title: "First-time setup" };

export default async function SetupPage() {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users);
  if (count > 0) redirect("/login");
  return (
    <>
      <h1 className="mb-3">First-time setup</h1>
      <p className="mb-6 text-sm text-stone-600">Create the first login. You can add more people later in Settings.</p>
      <SetupForm />
    </>
  );
}
