import Link from "next/link";
import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Choose a new password</h2>
      {token ? <ResetForm token={token} /> : <p className="text-sm text-red-700">This link is missing its code. Open the link from the email again.</p>}
      <p className="text-center text-sm"><Link href="/forgot" className="link">Ask for a new link</Link></p>
    </div>
  );
}
