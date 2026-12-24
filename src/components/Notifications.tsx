"use client";

import { useRef } from "react";
import Link from "next/link";
import type { NoticeGroup } from "@/lib/notifications";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";
import { markChangesSeen } from "@/app/actions";

const LOOK = {
  red: { icon: "bg-clay-50 text-clay-700", word: "Urgent" },
  amber: { icon: "bg-wheat-50 text-wheat-700", word: "Soon" },
  grey: { icon: "bg-soil-50 text-stone-600", word: "When you can" },
};

/** The bell at the top right, and the list it opens. `dark` is the one on the phone's green bar. No groups yet = still loading. */
export function Notifications({ groups, dark }: { groups?: NoticeGroup[]; dark?: boolean }) {
  const list = useRef<HTMLDialogElement>(null);
  const count = (groups ?? []).reduce((a, g) => a + (g.total ?? g.items.length), 0);
  return (
    <>
      <button
        type="button"
        onClick={() => list.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={count ? `Notifications, ${count}` : "Notifications"}
        className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${
          dark ? "bg-white/12 text-white hover:bg-white/20" : "border border-soil-300 bg-surface text-leaf-900 hover:border-stone-400 hover:bg-soil-50"
        }`}
      >
        <Icon name="bell" className="h-5 w-5" />
        {count ? (
          <span aria-hidden="true" className={`absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-clay-700 px-1 text-xs leading-none font-semibold text-white tabular-nums ring-2 ${dark ? "ring-[#1f5e3b]" : "ring-surface"}`}>
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </button>
      <Sheet ref={list} title="Notifications" className="sheet-corner rounded-t-3xl lg:rounded-3xl lg:border lg:border-soil-200">
        {!groups ? (
          <p className="px-3 pb-4 text-sm text-stone-600">Loading…</p>
        ) : count === 0 ? (
          <p className="px-3 pb-4 text-sm text-stone-600">All clear. Nothing is due and nothing needs fixing.</p>
        ) : (
          <div className="space-y-5">
            {groups.map((g) => (
              <section key={g.title}>
                <div className="flex items-center justify-between gap-3 px-3 pb-2">
                  <h3 className="text-sm font-semibold">{g.title}</h3>
                  {g.seenUpTo ? (
                    <form action={markChangesSeen}>
                      <input type="hidden" name="upTo" value={g.seenUpTo} />
                      <button className="btn-secondary btn-small">Mark as seen</button>
                    </form>
                  ) : null}
                </div>
                <ul className="space-y-2">
                  {g.items.map((n) => (
                    <li key={n.key}>
                      <Link href={n.href} className="flex min-h-13 items-center gap-3 rounded-xl border border-soil-300 bg-surface px-2.5 py-2 transition-[background-color,border-color] hover:border-stone-400 hover:bg-soil-50 active:bg-soil-50">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${LOOK[n.tone].icon}`}><Icon name={n.icon} className="h-5 w-5" /></span>
                        <span className="sr-only">{LOOK[n.tone].word}: </span>
                        <span className="min-w-0 flex-1 text-sm leading-snug">
                          <span className="block break-words text-leaf-900">{n.text}</span>
                          {n.note ? <span className={`block text-[13px] ${n.tone === "red" ? "font-medium text-clay-700" : "text-stone-500"}`}>{n.note}</span> : null}
                        </span>
                        <Icon name="chevron" className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
                {g.total && g.total > g.items.length ? <Link href="/history" className="btn-secondary mt-2 w-full">See all {g.total} in History</Link> : null}
              </section>
            ))}
          </div>
        )}
      </Sheet>
    </>
  );
}
