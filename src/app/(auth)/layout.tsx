import Image from "next/image";
import field from "@/assets/field.jpg";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-leaf-700 lg:grid lg:grid-cols-[1.25fr_1fr] lg:bg-surface">
      <aside className="relative h-[34dvh] min-h-52 lg:h-auto">
        <Image src={field} alt="Rows of crops running to the horizon in evening light" fill priority placeholder="blur" sizes="(min-width: 1024px) 56vw, 100vw" className="object-cover object-[50%_70%]" />
        {/* Darkens the photo behind the words. */}
        <div className="absolute inset-0 bg-linear-to-t from-[#1e2a1f]/85 via-[#1e2a1f]/15 to-[#1e2a1f]/10" />
        <div className="absolute inset-x-0 bottom-0 px-6 pb-12 text-white sm:px-10 lg:p-12">
          <p className="font-display text-[30px] leading-none font-semibold tracking-[-0.03em] lg:text-[44px]">Abundant Harvest</p>
          <p className="mt-2.5 max-w-[40ch] text-sm leading-relaxed text-leaf-50 lg:mt-4 lg:text-base">Sales, receipts, miles and deadlines in one place, ready for tax time.</p>
        </div>
      </aside>
      <main className="relative -mt-6 flex flex-1 justify-center rounded-t-3xl bg-surface px-6 pt-9 pb-10 lg:mt-0 lg:items-center lg:rounded-none">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
