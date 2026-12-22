/** Filters above a list, in one row on computers. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className="no-print mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">{children}</div>;
}
