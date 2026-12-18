export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" className="mx-auto mb-3 h-14 w-14" />
          <h1 className="text-xl font-bold">Abundant Harvest Books</h1>
          <p className="text-sm text-stone-500">Bookkeeping &amp; tax records</p>
        </div>
        <div className="card">{children}</div>
      </div>
    </div>
  );
}
