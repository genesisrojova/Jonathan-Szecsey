"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import { QUICK_ADD } from "./quick-add";
import { isActive, NavLinks, type NavGroup } from "./NavLinks";

/** A panel that slides up. It closes on a link tap, a tap or swipe outside it, the close button, or Escape. */
function Sheet({ ref, title, children }: { ref: React.RefObject<HTMLDialogElement | null>; title: string; children: React.ReactNode }) {
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="sheet no-print rounded-t-3xl bg-white p-0 lg:hidden"
      onClick={(e) => {
        if (e.target === ref.current || (e.target as HTMLElement).closest("a")) close();
      }}
      onTouchMove={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between pl-3">
          <h2 className="text-xl">{title}</h2>
          <button type="button" onClick={close} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-soil-50 text-stone-700">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** The phone's tab bar. Hidden on add and edit pages, where the Save button takes its place. */
export function PhoneBar({ groups, children }: { groups: NavGroup[]; children: React.ReactNode }) {
  const path = usePathname();
  const add = useRef<HTMLDialogElement>(null);
  const more = useRef<HTMLDialogElement>(null);

  // A new page was opened.
  useEffect(() => {
    add.current?.close();
    more.current?.close();
  }, [path]);

  const items = groups.flatMap((g) => g.items);
  const tab = (href: string, label?: string) => {
    const item = items.find((i) => i.href === href)!;
    return { ...item, label: label ?? item.label, on: isActive(path, item) };
  };
  const left = [tab("/", "Home"), tab("/sales")];
  const right = [tab("/expenses")];
  const moreOn = ![...left, ...right].some((t) => t.on);
  const onForm = path.startsWith("/new/") || path.startsWith("/edit/");

  const cls = (on: boolean) => `flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${on ? "text-leaf-700" : "text-stone-500"}`;
  const link = (t: ReturnType<typeof tab>) => (
    <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} className={cls(t.on)}>
      <Icon name={t.icon} solid={t.on} className="h-6 w-6" />
      {t.label}
    </Link>
  );

  return (
    <>
      <nav
        aria-label="Main"
        className={`no-print fixed inset-x-0 bottom-0 z-20 border-t border-soil-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden ${onForm ? "hidden" : ""}`}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-1">
          {left.map(link)}
          <button type="button" onClick={() => add.current?.showModal()} aria-label="Add a record" className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-leaf-700 text-white transition-transform active:scale-95">
            <Icon name="plus" className="h-6 w-6" />
          </button>
          {right.map(link)}
          <button type="button" onClick={() => more.current?.showModal()} className={cls(moreOn)}>
            <Icon name="more" solid={moreOn} className="h-6 w-6" />
            More
          </button>
        </div>
      </nav>

      <Sheet ref={add} title="Add a record">
        <div className="divide-y divide-soil-100">
          {QUICK_ADD.map((q) => (
            <Link key={q.entity} href={`/new/${q.entity}?back=${encodeURIComponent(path)}`} className="flex min-h-[72px] items-center gap-4 px-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-leaf-50 text-leaf-700">
                <Icon name={q.icon} className="h-6 w-6" />
              </span>
              <span className="flex-1">
                <span className="block text-base font-semibold text-leaf-900">{q.label}</span>
                <span className="block text-sm text-stone-500">{q.note}</span>
              </span>
              <Icon name="chevron" className="h-5 w-5 text-stone-400" />
            </Link>
          ))}
        </div>
      </Sheet>

      <Sheet ref={more} title="All pages">
        <NavLinks groups={groups} tiles />
        <div className="mt-5 border-t border-soil-100 px-3 pt-4">{children}</div>
      </Sheet>
    </>
  );
}
