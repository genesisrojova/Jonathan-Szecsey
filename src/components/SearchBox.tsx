"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { setViewYear } from "@/app/actions";
import { SCOPES, type Scope, type SearchGroup, type SearchItem } from "@/lib/search-types";
import { Icon } from "./Icon";
import { DateLeaf } from "./ui";

/** How many results each group shows before "Show more". */
const FEW = { all: 4, one: 12 };

const PILL = { red: "pill-red", amber: "pill-amber", green: "pill-green", grey: "pill-grey" };

/**
 * A search box with its results. It sits right under a page's header. While something is typed,
 * the results take the place of the rest of the page (.search-on in globals.css).
 * `scope` is the corner it looks in; "all" is everything.
 */
export function SearchBox({ scope, barClass = "", beside }: { scope: Scope; barClass?: string; /** Sits to the right of the box. */ beside?: React.ReactNode }) {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  // Kept in the address, so the Back button returns to the same results.
  const [q, setQ] = useState(params.get("q") ?? "");
  const [everywhere, setEverywhere] = useState(params.get("in") === "all");
  const [found, setFound] = useState<{ key: string; groups: SearchGroup[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const looking = everywhere ? "all" : scope;
  const text = q.trim();
  const key = `${looking} ${text}`;

  useEffect(() => {
    if (!text) {
      setFound(null);
      setFailed(false);
      return;
    }
    const stop = new AbortController();
    const wait = setTimeout(async () => {
      try {
        const res = await fetch("/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ q: text, scope: looking }),
          signal: stop.signal,
        });
        // Signed out since the page was opened.
        if (res.status === 401 || res.redirected) return window.location.assign("/login");
        if (!res.ok) throw new Error();
        const groups = (await res.json()) as SearchGroup[];
        setFailed(false);
        setFound({ key, groups });
      } catch {
        if (!stop.signal.aborted) setFailed(true);
      }
    }, 200);
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
  }, [text, looking, key, tries]);

  const remember = (value: string, all: boolean) => {
    const p = new URLSearchParams(window.location.search);
    if (value.trim()) p.set("q", value.trim());
    else p.delete("q");
    if (value.trim() && all && scope !== "all") p.set("in", "all");
    else p.delete("in");
    window.history.replaceState(null, "", p.size ? `${path}?${p}` : path);
  };
  const change = (value: string, all = value.trim() ? everywhere : false) => {
    setQ(value);
    setEverywhere(all);
    remember(value, all);
  };

  /** Opens a result the ordinary link can't: one from another year, or one further down this same page. */
  const open = async (e: React.MouseEvent, item: SearchItem) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    const [to, id] = item.href.split("#");
    if (!item.year && to !== path) return;
    e.preventDefault();
    if (item.year) {
      const form = new FormData();
      form.set("year", String(item.year));
      await setViewYear(form);
    }
    if (to !== path) return router.push(item.href);
    change("");
    if (!id) return window.scrollTo(0, 0);
    // The page comes back once the box is empty, and after a year change once it has loaded.
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 100));
      const el = document.getElementById(id);
      if (!el || !el.offsetParent) continue;
      const folded = el.closest("details");
      if (folded) folded.open = true;
      el.scrollIntoView({ block: "center" });
      if (el.matches("input, select")) el.focus({ preventScroll: true });
      return;
    }
  };

  const groups = found?.groups ?? [];
  const waiting = !!text && !failed && found?.key !== key;
  const count = groups.reduce((a, g) => a + g.count, 0);

  return (
    <div className={`no-print ${text ? "search-on" : ""}`}>
      <div className={`flex items-center gap-2 ${barClass}`}>
        <form
          role="search"
          aria-label={SCOPES[scope].label}
          className="relative min-w-0 flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            input.current?.blur(); // puts the phone keyboard away
          }}
        >
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-stone-500" />
          <input
            ref={input}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            maxLength={100}
            value={q}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && q) change("");
            }}
            aria-label={SCOPES[scope].label}
            placeholder={SCOPES[scope].placeholder}
            className="input pr-11! pl-10.5!"
          />
          {q ? (
            <button type="button" onClick={() => { change(""); input.current?.focus(); }} aria-label="Clear search" className="absolute top-0 right-0 grid h-full w-11 place-items-center text-stone-500 hover:text-leaf-900">
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </form>
        {beside}
      </div>

      {text ? (
        <div className={`pt-5 pb-4 transition-opacity ${waiting && found ? "opacity-60" : ""}`}>
          <p role="status" className="mb-4 text-sm text-stone-600">
            {failed ? "The search didn't go through. Check your connection and try again."
              : !found ? "Searching…"
              : count === 0 ? `Nothing found for “${text}”${looking === "all" ? "" : " here"}. Try fewer words, a name, an amount or a date like June 3.`
              : `${count} found${looking === "all" ? "" : `. ${SCOPES[looking].label.replace("Search ", "").replace(/^./, (c) => c.toUpperCase())} only`}, all years included.`}
          </p>
          {failed ? <button type="button" className="btn-secondary" onClick={() => { setFailed(false); setTries(tries + 1); }}>Try again</button> : null}
          {failed ? null : <div className="space-y-7">
            {groups.map((g) => <Group key={`${found?.key} ${g.key}`} group={g} few={looking === "all" ? FEW.all : FEW.one} onOpen={open} />)}
          </div>}
          {looking !== "all" && !failed && found ? (
            <button type="button" onClick={() => change(q, true)} className="btn-secondary mt-6 max-sm:w-full">
              <Icon name="search" className="h-4 w-4" />
              Search the whole app instead
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Group({ group: g, few, onOpen }: { group: SearchGroup; few: number; onOpen: (e: React.MouseEvent, item: SearchItem) => void }) {
  const [more, setMore] = useState(false);
  const shown = more ? g.items : g.items.slice(0, few);
  return (
    <section aria-label={g.title}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="flex items-center gap-2">
          {g.title}
          <span className="font-sans text-sm font-normal text-stone-500">{g.count}</span>
        </h2>
        {g.total ? <span className="text-sm font-medium text-stone-700 tabular-nums">{g.total}</span> : null}
      </div>
      <ul className="divide-y divide-soil-100 overflow-hidden rounded-2xl border border-soil-200">
        {shown.map((i, n) => (
          <li key={n}>
            <Link href={i.href} prefetch={false} onClick={(e) => onOpen(e, i)} className="flex items-center gap-3.5 px-4 py-3 hover:bg-soil-50 focus-visible:-outline-offset-2 active:bg-soil-50">
              {i.date !== undefined ? (
                <DateLeaf date={i.date} tone={i.pill?.tone === "red" ? "red" : undefined} />
              ) : (
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-leaf-50 text-leaf-700"><Icon name={g.icon} className="h-5 w-5" /></span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[15px] leading-snug font-semibold break-words text-leaf-900">{i.title}</span>
                  {i.amount ? <span className="shrink-0 text-[15px] font-semibold text-leaf-900 tabular-nums">{i.amount}</span> : null}
                </span>
                {i.lines?.map((l, k) => <span key={k} className="mt-0.5 line-clamp-2 text-sm leading-snug break-words text-stone-600">{l}</span>)}
                {i.pill ? <span className={`pill mt-1.5 ${PILL[i.pill.tone]}`}>{i.pill.text}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {g.items.length > few ? (
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="btn-secondary btn-small mt-2.5">
          {more ? "Show fewer" : `Show ${g.items.length - few} more`}
        </button>
      ) : null}
      {more && g.count > g.items.length ? <p className="hint">Showing the first {g.items.length} of {g.count}. Add another word to narrow it down.</p> : null}
    </section>
  );
}
