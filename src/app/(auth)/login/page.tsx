import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users);
  if (count === 0) redirect("/setup");
  return (
    <>
      <h1 className="mb-6">Sign in</h1>
      <LoginForm />
    </>
  );
}
