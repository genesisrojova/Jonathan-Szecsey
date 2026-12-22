import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface p-6 text-center">
      <h1>This page isn&apos;t here</h1>
      <p className="text-sm text-stone-600">The entry may have been deleted, or the address is wrong.</p>
      <Link href="/" className="btn">Go to the dashboard</Link>
    </main>
  );
}
