import Link from "next/link";
import { logout } from "@/app/actions";
import { NavLinks, type NavGroup } from "./NavLinks";
import { Icon } from "./Icon";
import { PhoneBar } from "./PhoneBar";
import { YearSelect } from "./YearSelect";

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
  {
    items: [
      { href: "/playbook", label: "Playbook", icon: "playbook" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ],
  },
];

function SignOut({ className }: { className: string }) {
  return (
    <form action={logout}>
      <button className={className}>
        <Icon name="signOut" className="h-[18px] w-[18px]" />
        Sign out
      </button>
    </form>
  );
}

export function Nav({ year, userName }: { year: number; userName: string }) {
  return (
    <>
      {/* Phone and tablet: brand bar on top, tab bar at the bottom. */}
      <header className="no-print sticky top-0 z-20 bg-leaf-700 pt-[env(safe-area-inset-top)] text-white lg:hidden">
        <div className="flex h-14 items-center justify-between px-4 sm:px-8">
          <Link href="/" className="font-display text-[19px] font-semibold tracking-[-0.02em]">Abundant Harvest</Link>
          <YearSelect year={year} id="year-phone" dark />
        </div>
      </header>
      <PhoneBar groups={NAV}>
        <div className="flex items-center justify-between gap-3">
          <span className="truncate text-sm text-stone-500">Signed in as {userName}</span>
          <SignOut className="btn-secondary" />
        </div>
      </PhoneBar>

      {/* Computer */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 flex-col lg:flex">
        <div className="px-6 pt-7 pb-6">
          <Link href="/" className="block font-display text-[21px] leading-tight font-semibold tracking-[-0.025em] text-leaf-700">Abundant Harvest</Link>
          <div className="mt-0.5 text-[13px] text-stone-500">Farm books and taxes</div>
        </div>
        <div className="flex-1 overflow-y-auto px-3">
          <NavLinks groups={NAV} />
        </div>
        <div className="space-y-2 px-3 pt-3 pb-4">
          <div className="px-3">
            <YearSelect year={year} id="year" />
          </div>
          <div className="flex items-center justify-between gap-2 px-3 pt-1 text-sm">
            <span className="truncate text-stone-600">{userName}</span>
            <SignOut className="flex min-h-9 items-center gap-1.5 whitespace-nowrap text-stone-600 hover:text-leaf-900" />
          </div>
        </div>
      </aside>
    </>
  );
}
