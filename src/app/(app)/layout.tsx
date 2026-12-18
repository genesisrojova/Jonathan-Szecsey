import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/auth";
import { getYear } from "@/lib/reports";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const year = await getYear();
  return (
    <div>
      <Nav year={year} userName={user.name} />
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-6 lg:ml-56 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
