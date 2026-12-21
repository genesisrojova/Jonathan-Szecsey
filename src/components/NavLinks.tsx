"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

export type NavItem = { href: string; label: string; icon: string; match?: string[] };
export type NavGroup = { title?: string; items: NavItem[] };

function isActive(path: string, item: NavItem) {
  if (item.href === "/") return path === "/" || path.startsWith("/dashboard/");
  if (path === item.href || path.startsWith(item.href + "/")) return true;
  // Add and edit pages belong to the page they came from, e.g. /new/sales -> Sales.
  return (item.match ?? []).some((m) => path.startsWith(`/new/${m}`) || path.startsWith(`/edit/${m}/`));
}

export function NavLinks({ groups, compact }: { groups: NavGroup[]; compact?: boolean }) {
  const path = usePathname();
  return (
    <nav className={compact ? "grid grid-cols-2 gap-1" : "space-y-5"}>
      {groups.map((g, gi) => (
        <div key={gi} className={compact ? "contents" : "space-y-0.5"}>
          {g.title && !compact ? <div className="px-3 pb-1 text-[10px] font-semibold tracking-[0.14em] text-leaf-300 uppercase">{g.title}</div> : null}
          {g.items.map((n) => {
            const on = isActive(path, n);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  on ? "bg-soil-50 text-leaf-900 shadow-sm" : "text-leaf-100 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon name={n.icon} className={`h-4 w-4 shrink-0 ${on ? "text-leaf-600" : "text-leaf-300"}`} />
                {n.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function CurrentPageName({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  const item = groups.flatMap((g) => g.items).find((n) => isActive(path, n));
  return <span className="text-sm text-leaf-200">{item?.label ?? ""}</span>;
}
