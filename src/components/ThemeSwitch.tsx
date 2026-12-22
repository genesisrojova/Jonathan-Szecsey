"use client";

import { startTransition, useEffect, useState } from "react";
import { setTheme } from "@/app/actions";
import { THEME_BAR, type Theme } from "@/lib/theme";

/** Light or dark. Changes at once and is remembered on this device. */
export function ThemeSwitch() {
  const [theme, setNow] = useState<Theme>("light");
  useEffect(() => setNow(document.documentElement.dataset.theme === "dark" ? "dark" : "light"), []);

  function pick(next: Theme) {
    setNow(next);
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_BAR[next]);
    startTransition(() => setTheme(next));
  }

  return (
    <div role="radiogroup" aria-label="Theme" className="flex rounded-xl bg-soil-50 p-1">
      {(["light", "dark"] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={theme === t}
          onClick={() => pick(t)}
          className={`min-h-10 rounded-lg px-5 text-sm font-medium sm:min-h-9 ${theme === t ? "bg-leaf-700 text-white" : "text-stone-600 hover:text-leaf-900"}`}
        >
          {t === "light" ? "Light" : "Dark"}
        </button>
      ))}
    </div>
  );
}
