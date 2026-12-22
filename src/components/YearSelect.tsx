"use client";

import { setViewYear } from "@/app/actions";

/** Picks which year the whole app shows. Changes as soon as a year is chosen. */
export function YearSelect({ year, id, dark }: { year: number; id: string; dark?: boolean }) {
  return (
    <form action={setViewYear}>
      <label htmlFor={id} className="sr-only">Year to show</label>
      <select
        key={year}
        id={id}
        name="year"
        defaultValue={year}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className={
          dark
            ? "select-on-dark h-10 rounded-full bg-white/12 pr-9 pl-4 text-base font-medium text-white tabular-nums"
            : "input-small w-full font-medium tabular-nums"
        }
      >
        {[year - 1, year, year + 1].map((y) => (
          <option key={y} value={y} className="text-stone-900">{y}</option>
        ))}
      </select>
    </form>
  );
}
