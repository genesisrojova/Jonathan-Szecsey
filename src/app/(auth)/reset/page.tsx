import Link from "next/link";
import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="space-y-6">
      <h1>Choose a new password</h1>
      {token ? <ResetForm token={token} /> : <p className="text-sm text-clay-700">This link is missing its code. Open the link from the email again.</p>}
      <p className="text-center text-sm"><Link href="/forgot" className="link">Ask for a new link</Link></p>
    </div>
  );
}
