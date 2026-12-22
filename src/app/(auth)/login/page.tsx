import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { LoginForm, SignUpForm } from "@/components/AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/");
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.users);
  if (count === 0) {
    return (
      <>
        <h1 className="mb-3">Create the first login</h1>
        <p className="mb-6 text-sm text-stone-600">You can invite more people later in Settings.</p>
        <SignUpForm first />
      </>
    );
  }
  return (
    <>
      <h1 className="mb-1.5">Sign in</h1>
      <p className="mb-6 text-sm text-stone-600">Use the email and password you were given. The first time, a short setup gets you started.</p>
      <LoginForm />
      <details className="mt-8 border-t border-soil-200 pt-5">
        <summary className="text-sm font-medium text-leaf-700">New here? Create your login</summary>
        <p className="mt-3 mb-4 text-sm text-stone-600">These are private farm records, so a new login needs an invite code.</p>
        <SignUpForm />
      </details>
    </>
  );
}
