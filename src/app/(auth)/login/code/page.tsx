import Link from "next/link";
import { redirect } from "next/navigation";
import { CodeForm } from "@/components/AuthForms";
import { pendingSignIn } from "@/lib/auth";

export const metadata = { title: "Enter your code" };

/** The second step of signing in on a phone or computer the app doesn't know yet. */
export default async function CodePage() {
  if (!(await pendingSignIn())) redirect("/login");
  return (
    <>
      <h1 className="mb-1.5">Enter your code</h1>
      <p className="mb-6 text-sm text-stone-600">This phone or computer is new to us, so we need to check it&apos;s you.</p>
      <CodeForm />
      <p className="mt-6 text-center text-sm"><Link href="/login" className="link">Back to sign in</Link></p>
    </>
  );
}
