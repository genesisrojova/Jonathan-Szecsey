"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { saveStock, type FormState } from "@/app/actions";

export type StockRow = { id: number; item: string; unit: string | null; label: string; lowAt: string; tone: "green" | "red" | "amber" | "grey" };

const MODES = [
  { key: "added", label: "Add a harvest", help: "Type what you just picked. It goes on top of what is left." },
  { key: "count", label: "Count again", help: "Type what you have right now. It replaces the old number." },
  { key: "low", label: "Set alerts", help: "Type the number at which you want to be told an item is running low. It shows under your bell." },
] as const;

/** Every item with one box each. Items left empty stay as they are. */
export function StockForm({ rows }: { rows: StockRow[] }) {
  const [mode, setMode] = useState<(typeof MODES)[number]["key"]>("added");
  const [state, action, pending] = useActionState<FormState, FormData>(saveStock, undefined);

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        // Submit by hand so the form keeps what was typed if the server sends back an error.
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <input type="hidden" name="mode" value={mode} />
      <div>
        <div role="radiogroup" aria-label="What are you doing?" className="flex rounded-xl bg-soil-50 p-1">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              role="radio"
              aria-checked={mode === m.key}
              onClick={() => setMode(m.key)}
              className={`min-h-11 flex-1 rounded-lg px-2 text-sm font-medium lg:min-h-9 ${mode === m.key ? "bg-surface text-leaf-900 shadow-[0_1px_3px_rgb(30_42_31/0.14)]" : "text-stone-600 hover:text-leaf-900"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-stone-600">{MODES.find((m) => m.key === mode)!.help} Leave the others empty.</p>
      </div>

      <ul className="divide-y divide-soil-100 border-y border-soil-100">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <label htmlFor={`q-${r.id}`} className="min-w-0 flex-1">
              <span className="block text-base leading-snug font-semibold text-leaf-900 sm:text-sm">{r.item}</span>
              <span className={`mt-1 pill pill-${r.tone}`}>{r.label}</span>
              {mode === "low" ? <span className="ml-2 text-[13px] text-stone-600">{r.lowAt}</span> : null}
            </label>
            <input id={`q-${r.id}`} name={`q-${r.id}`} className="input w-24 text-right tabular-nums" inputMode="decimal" autoComplete="off" />
            <span className="w-14 shrink-0 truncate text-sm text-stone-600">{r.unit}</span>
          </li>
        ))}
      </ul>

      {state?.error ? <p className="rounded-xl bg-clay-50 px-4 py-3 text-sm text-clay-700" role="alert">{state.error}</p> : null}

      <div className="no-print sticky bottom-0 z-10 -mx-4 flex gap-2 border-t border-soil-200 bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:border-0 sm:px-0 sm:pt-0">
        <Link href="/prices" className="btn-secondary flex-1 sm:flex-none">Cancel</Link>
        <button className="btn flex-[2] sm:flex-none" disabled={pending}>{pending ? "Saving…" : mode === "low" ? "Save alerts" : "Save stock"}</button>
      </div>
    </form>
  );
}
