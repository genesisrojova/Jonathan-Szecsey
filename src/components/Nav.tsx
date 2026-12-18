import { NavLinks, type NavItem } from "./NavLinks";
import { logout, setViewYear } from "@/app/actions";

export const NAV: NavItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/sales", label: "Sales", match: ["sales"] },
  { href: "/expenses", label: "Expenses", match: ["expenses"] },
  { href: "/mileage", label: "Mileage", match: ["mileage"] },
  { href: "/equipment", label: "Equipment", match: ["equipment"] },
  { href: "/labor", label: "Labor", match: ["labor", "workers"] },
  { href: "/customers", label: "Customers", match: ["customers"] },
  { href: "/prices", label: "Price list", match: ["prices"] },
  { href: "/sales-tax", label: "Sales tax" },
  { href: "/deadlines", label: "Deadlines", match: ["deadlines"] },
  { href: "/cpa", label: "CPA packet" },
  { href: "/settings", label: "Settings" },
];

function YearPicker({ year }: { year: number }) {
  const years = [year - 1, year, year + 1];
  return (
    <form action={setViewYear} className="flex items-center gap-2">
      <label htmlFor="year" className="text-xs font-medium text-leaf-100">Year</label>
      <select id="year" name="year" defaultValue={year} className="rounded-md border-0 bg-leaf-800 px-2 py-1 text-sm text-white">
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      <button className="rounded-md bg-leaf-600 px-2 py-1 text-xs font-semibold text-white hover:bg-leaf-800">Go</button>
    </form>
  );
}

export function Nav({ year, userName }: { year: number; userName: string }) {
  return (
    <>
      {/* Phone and tablet */}
      <header className="no-print sticky top-0 z-20 bg-leaf-700 text-white shadow lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
            <span className="font-semibold">Abundant Harvest Books</span>
            <span className="rounded-md border border-leaf-600 px-3 py-1 text-sm group-open:bg-leaf-800">Menu</span>
          </summary>
          <NavLinks items={NAV} className="grid grid-cols-2 gap-1 px-3 pb-3" />
          <div className="flex items-center justify-between border-t border-leaf-600 px-4 py-3">
            <YearPicker year={year} />
            <form action={logout}>
              <button className="text-sm text-leaf-100 underline">Sign out</button>
            </form>
          </div>
        </details>
      </header>
      {/* Computer */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-56 flex-col bg-leaf-700 text-white lg:flex">
        <div className="px-4 py-5">
          <div className="text-lg leading-tight font-bold">Abundant Harvest</div>
          <div className="text-xs text-leaf-100">Bookkeeping &amp; tax</div>
        </div>
        <NavLinks items={NAV} className="flex-1 space-y-0.5 overflow-y-auto px-2" />
        <div className="space-y-3 border-t border-leaf-600 px-4 py-4">
          <YearPicker year={year} />
          <div className="flex items-center justify-between text-xs text-leaf-100">
            <span>{userName}</span>
            <form action={logout}>
              <button className="underline">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
