import { Suspense } from "react";
import { Nav } from "@/components/Nav";
import { Notifications } from "@/components/Notifications";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/notifications";
import { getYear } from "@/lib/reports";

export const dynamic = "force-dynamic";

async function Bell({ twoStep, owner, dark }: { twoStep: boolean; owner: boolean; dark?: boolean }) {
  return <Notifications groups={await getNotifications(twoStep, owner)} dark={dark} />;
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const year = await getYear();
  // The page doesn't wait for the bell's list.
  const bell = (dark?: boolean) => (
    <Suspense fallback={<Notifications dark={dark} />}>
      <Bell twoStep={user.twoStep} owner={user.owner} dark={dark} />
    </Suspense>
  );
  return (
    <div className="lg:pl-60">
      <Nav year={year} userName={user.name} bell={bell(true)} />
      {/* On computers the page is a white sheet set into a cream frame. */}
      <div className="lg:py-2 lg:pr-2">
        <main className="bg-surface pb-[calc(6rem+env(safe-area-inset-bottom))] max-lg:has-[[data-record-form]]:pb-0 lg:min-h-[calc(100dvh-1rem)] lg:rounded-2xl lg:border lg:border-soil-200 lg:pb-10">
          <div className="relative mx-auto max-w-[1160px] px-4 pt-6 sm:px-8 lg:px-10 lg:pt-9">
            {children}
            {/* Computer: the page's top right corner. Page headers leave room for it. */}
            <div className="no-print absolute top-9 right-10 z-10 hidden lg:block">{bell()}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
