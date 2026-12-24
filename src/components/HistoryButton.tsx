"use client";

import { Icon } from "./Icon";

/** Opens the page's own History box and goes to it. */
export function HistoryButton() {
  return (
    <button
      type="button"
      className="btn-secondary"
      onClick={() => {
        const box = document.getElementById("history") as HTMLDetailsElement | null;
        if (!box) return;
        box.open = true;
        box.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      <Icon name="history" className="h-4 w-4" />
      History
    </button>
  );
}
