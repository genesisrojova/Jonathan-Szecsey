import Link from "next/link";
import { readHistory, type SectionKey } from "@/lib/history";
import { HistoryList } from "./HistoryList";
import { Icon } from "./Icon";

const SHOWN = 10;

/** The History box at the end of a section's page: only that section's changes. HistoryButton at the top opens it. */
export async function HistoryBox({ section }: { section: SectionKey }) {
  const { rows, total } = await readHistory({ section });
  return (
    <details id="history" className="no-print card mt-6 scroll-mt-20">
      <summary className="text-sm font-medium text-leaf-700">
        <span className="inline-flex items-center gap-2"><Icon name="history" className="h-5 w-5" />History{total ? ` (${total})` : ""}</span>
      </summary>
      {rows.length ? <HistoryList rows={rows.slice(0, SHOWN)} /> : <p className="mt-3 text-sm text-stone-600">Nothing yet. Everything added, changed or removed here will be listed with who did it and when.</p>}
      {total > SHOWN ? <Link href={`/history?section=${section}`} className="btn-secondary mt-2">See all {total}</Link> : null}
    </details>
  );
}
