export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-leaf-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="h-10 w-10" />
          <span className="font-serif text-xl font-semibold">Abundant Harvest</span>
        </div>
        <div className="max-w-md">
          <p className="font-serif text-[34px] leading-tight font-medium">From the field to the chef&apos;s pass, and every number in between.</p>
          <p className="mt-4 text-sm leading-relaxed text-leaf-200">Sales, receipts, miles and deadlines in one place, ready for tax time.</p>
        </div>
        <p className="text-xs text-leaf-300">Abundant Harvest LLC · Georgia</p>
        {/* Soft rows, like planted beds. */}
        <svg className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 text-leaf-600/40" viewBox="0 0 200 200" fill="none" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M0 ${60 + i * 24} Q100 ${30 + i * 24} 200 ${60 + i * 24}`} stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          ))}
        </svg>
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center lg:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" className="mx-auto mb-4 h-12 w-12 lg:hidden" />
            <h1 className="text-[28px] font-semibold">Welcome back</h1>
            <p className="mt-1 text-sm text-stone-500">Abundant Harvest farm books</p>
          </div>
          <div className="card p-6 sm:p-7">{children}</div>
        </div>
      </main>
    </div>
  );
}
