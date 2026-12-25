import Link from "next/link";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Link ended" };

export default async function GuideClosedPage() {
  await requireUser();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center">
      <h1>This link has ended</h1>
      <p className="max-w-[44ch] text-base text-stone-600">Links to this page only work for a few days. To open it again, ask the person who sent it for a new link.</p>
      <Link href="/" className="btn">Go to the dashboard</Link>
    </main>
  );
}
