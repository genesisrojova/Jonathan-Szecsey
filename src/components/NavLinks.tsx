"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

export type NavItem = { href: string; label: string; icon: string; match?: string[] };
export type NavGroup = { title?: string; items: NavItem[] };

export function isActive(path: string, item: NavItem) {
  if (item.href === "/") return path === "/" || path.startsWith("/dashboard/");
  if (path === item.href || path.startsWith(item.href + "/")) return true;
  // Add and edit pages belong to the page they came from, e.g. /new/sales -> Sales.
  return (item.match ?? []).some((m) => path.startsWith(`/new/${m}`) || path.startsWith(`/edit/${m}/`));
}

/** All pages, each one a button. `tiles` is the roomier version used in the phone's More sheet. */
export function NavLinks({ groups, tiles }: { groups: NavGroup[]; tiles?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="All pages" className={tiles ? "space-y-5" : "space-y-3.5"}>
      {groups.map((g, gi) => (
        <div key={gi}>
          {g.title ? <div className="px-1 pb-1.5 text-[13px] text-stone-500">{g.title}</div> : null}
          <div className={tiles ? "grid grid-cols-2 gap-2" : "space-y-1.5"}>
            {g.items.map((n) => {
              const on = isActive(path, n);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={on ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg border px-3 font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${tiles ? "min-h-12 text-base" : "min-h-9 text-sm"} ${
                    on ? "border-transparent bg-leaf-700 text-white" : "border-soil-300 bg-surface text-leaf-900 hover:border-stone-400 hover:bg-soil-50"
                  }`}
                >
                  <Icon name={n.icon} className={`h-5 w-5 shrink-0 ${on ? "text-leaf-200" : "text-leaf-700"}`} />
                  {n.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
