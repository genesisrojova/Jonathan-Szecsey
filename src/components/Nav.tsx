import { logout, setViewYear } from "@/app/actions";
import { CurrentPageName, NavLinks, type NavGroup } from "./NavLinks";
import { Icon } from "./Icon";

export const NAV: NavGroup[] = [
  { items: [{ href: "/", label: "Dashboard", icon: "dashboard" }] },
  {
    title: "Record",
    items: [
      { href: "/sales", label: "Sales", icon: "sales", match: ["sales"] },
      { href: "/expenses", label: "Expenses", icon: "expenses", match: ["expenses"] },
      { href: "/mileage", label: "Mileage", icon: "mileage", match: ["mileage"] },
      { href: "/equipment", label: "Equipment", icon: "equipment", match: ["equipment"] },
      { href: "/labor", label: "Labor", icon: "labor", match: ["labor", "workers"] },
    ],
  },
  {
    title: "Buyers",
    items: [
      { href: "/customers", label: "Customers", icon: "customers", match: ["customers"] },
      { href: "/prices", label: "Price list", icon: "prices", match: ["prices"] },
    ],
  },
  {
    title: "Taxes",
    items: [
      { href: "/sales-tax", label: "Sales tax", icon: "salesTax" },
      { href: "/deadlines", label: "Deadlines", icon: "deadlines", match: ["deadlines"] },
      { href: "/cpa", label: "CPA packet", icon: "cpa" },
    ],
  },
  { items: [{ href: "/settings", label: "Settings", icon: "settings" }] },
];

function Brand({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icon.svg" alt="" className={small ? "h-8 w-8" : "h-9 w-9"} />
      <div className="leading-tight">
        <div className={`font-serif font-semibold text-white ${small ? "text-base" : "text-[17px]"}`}>Abundant Harvest</div>
        {!small && <div className="text-[11px] tracking-wide text-leaf-300">Farm books &amp; taxes</div>}
      </div>
    </div>
  );
}

function YearPicker({ year }: { year: number }) {
  const years = [year - 1, year, year + 1];
  return (
    <form action={setViewYear} className="flex items-center gap-2">
      <label htmlFor="year" className="text-xs font-medium text-leaf-300">Year</label>
      <select id="year" name="year" defaultValue={year} className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-sm text-white">
        {years.map((y) => (
          <option key={y} value={y} className="text-stone-900">{y}</option>
        ))}
      </select>
      <button className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/20">Go</button>
    </form>
  );
}

export function Nav({ year, userName }: { year: number; userName: string }) {
  return (
    <>
      {/* Phone and tablet */}
      <header className="no-print sticky top-0 z-20 bg-leaf-700 text-white shadow-md lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <Brand small />
            <span className="flex items-center gap-3">
              <CurrentPageName groups={NAV} />
              <span className="rounded-lg border border-white/15 p-1.5 group-open:bg-white/10" aria-label="Menu">
                <Icon name="menu" className="h-5 w-5" />
              </span>
            </span>
          </summary>
          <div className="px-3 pb-3">
            <NavLinks groups={NAV} compact />
          </div>
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-3">
            <YearPicker year={year} />
            <form action={logout}>
              <button className="text-sm text-leaf-200 underline underline-offset-2">Sign out</button>
            </form>
          </div>
        </details>
      </header>
      {/* Computer */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 flex-col bg-leaf-700 text-white lg:flex">
        <div className="px-5 pt-6 pb-7">
          <Brand />
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <NavLinks groups={NAV} />
        </div>
        <div className="space-y-3 border-t border-white/10 px-5 py-4">
          <YearPicker year={year} />
          <div className="flex items-center justify-between text-xs text-leaf-200">
            <span className="truncate">{userName}</span>
            <form action={logout}>
              <button className="underline underline-offset-2 hover:text-white">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
