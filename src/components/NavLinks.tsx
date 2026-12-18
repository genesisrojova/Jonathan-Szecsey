"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; match?: string[] };

function isActive(path: string, item: NavItem) {
  if (item.href === "/") return path === "/";
  if (path === item.href || path.startsWith(item.href + "/")) return true;
  // Add and edit pages belong to the page they came from, e.g. /new/sales -> Sales.
  return (item.match ?? []).some((m) => path.startsWith(`/new/${m}`) || path.startsWith(`/edit/${m}/`));
}

export function NavLinks({ items, className }: { items: NavItem[]; className?: string }) {
  const path = usePathname();
  return (
    <nav className={className}>
      {items.map((n) => {
        const on = isActive(path, n);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`block rounded-md px-3 py-2 text-sm font-medium ${on ? "bg-white text-leaf-800 shadow-sm" : "text-leaf-50 hover:bg-leaf-800"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
