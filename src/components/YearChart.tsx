"use client";

import { useState } from "react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Money in and out for each month. Point at, tap or tab to a month to read its numbers. */
export function YearChart({ totalIn, totalOut }: { totalIn: number[]; totalOut: number[] }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...totalIn, ...totalOut, 0);
  const h = (v: number) => (max > 0 && v > 0 ? `max(3px, ${(v / max) * 100}%)` : "0px");
  const key = (color: string, name: string, months: number[]) => (
    <span className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-[3px] ${color}`} aria-hidden="true" />
      {name}
      {at != null ? <span className="font-semibold text-white tabular-nums">{usd(months[at])}</span> : null}
    </span>
  );
  return (
    <div className="relative flex flex-col" onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
      <div className={`pointer-events-none flex min-h-7 items-center gap-4 text-sm text-leaf-100 max-lg:absolute max-lg:inset-x-0 max-lg:-top-2 max-lg:z-10 max-lg:bg-leaf-700 lg:mb-3 ${at == null ? "max-lg:hidden" : ""}`} aria-live="polite">
        {at != null ? <span className="w-8 font-semibold text-white">{MONTHS[at]}</span> : null}
        {key("bg-leaf-200", at != null ? "In" : "Money in", totalIn)}
        {key("bg-wheat-500", at != null ? "Out" : "Money out", totalOut)}
      </div>
      <div className="relative flex h-31 lg:h-auto lg:min-h-48 lg:flex-1">
        {max === 0 ? (
          <p className="absolute inset-x-0 top-1/3 text-center text-sm text-leaf-200">Each month fills in as sales and expenses are added.</p>
        ) : null}
        {MONTHS.map((m, i) => (
          <button
            key={m}
            type="button"
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onClick={() => setAt(i)}
            aria-label={`${m}: ${usd(totalIn[i])} in, ${usd(totalOut[i])} out`}
            className={`flex flex-1 flex-col rounded-lg pt-6 lg:pt-1 focus-visible:outline-white ${at === i ? "bg-white/10" : ""}`}
          >
            <span className="flex min-h-0 w-full flex-1 items-end justify-center gap-0.5 border-b border-white/20">
              <span className="w-[32%] max-w-3.5 rounded-t-[4px] bg-leaf-200" style={{ height: h(totalIn[i]) }} />
              <span className="w-[32%] max-w-3.5 rounded-t-[4px] bg-wheat-500" style={{ height: h(totalOut[i]) }} />
            </span>
            <span className={`pt-1.5 text-xs leading-4 ${at === i ? "text-white" : "text-leaf-200"}`}>
              {m[0]}<span className="hidden sm:inline">{m.slice(1)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
