import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/auth";
import { getYear } from "@/lib/reports";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const year = await getYear();
  return (
    <div className="lg:pl-60">
      <Nav year={year} userName={user.name} />
      {/* On computers the page is a white sheet set into a cream frame. */}
      <div className="lg:py-2 lg:pr-2">
        <main className="bg-surface pb-[calc(6rem+env(safe-area-inset-bottom))] max-lg:has-[[data-record-form]]:pb-0 lg:min-h-[calc(100dvh-1rem)] lg:rounded-2xl lg:border lg:border-soil-200 lg:pb-10">
          <div className="mx-auto max-w-[1160px] px-4 pt-6 sm:px-8 lg:px-10 lg:pt-9">{children}</div>
        </main>
      </div>
    </div>
  );
}
