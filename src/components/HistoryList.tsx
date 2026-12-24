import Link from "next/link";
import { SECTIONS, isSection, type HistoryRow } from "@/lib/history";

const when = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const LOOK = {
  added: { word: "Added", pill: "pill-green" },
  changed: { word: "Changed", pill: "pill-amber" },
  removed: { word: "Removed", pill: "pill-red" },
  sent: { word: "Sent", pill: "pill-grey" },
};

/** Changes, newest first: who, when, what it was and what it became. `showSection` names the page each one belongs to. */
export function HistoryList({ rows, showSection }: { rows: HistoryRow[]; showSection?: boolean }) {
  return (
    <ul className="divide-y divide-soil-100">
      {rows.map((h) => {
        const section = isSection(h.section) ? SECTIONS[h.section] : null;
        return (
          <li key={h.id} className="py-4 text-sm leading-relaxed">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className={`pill ${LOOK[h.action].pill}`}>{LOOK[h.action].word}</span>
              <span className="text-stone-600">
                {h.kind}
                {showSection && section ? <> in <Link href={section.href} className="link">{section.label}</Link></> : null}
              </span>
            </div>
            <p className="mt-1.5 font-semibold break-words text-leaf-900">
              {h.entity && h.recordId && h.action !== "removed" ? <Link href={`/edit/${h.entity}/${h.recordId}`} className="hover:underline">{h.title}</Link> : h.title}
            </p>
            <p className="text-stone-600">By {h.userName}, <time dateTime={h.at.toISOString()}>{when.format(h.at)}</time></p>
            {h.details.length ? (
              <details className="mt-1" open={h.action === "changed" && h.details.length <= 4}>
                <summary className="inline-flex min-h-9 items-center text-sm font-medium text-leaf-700">
                  {h.action === "changed" ? "What changed" : h.action === "removed" ? "What it said" : "Details"}
                </summary>
                <dl className="mt-1 space-y-1.5 border-l-2 border-soil-200 pl-3.5">
                  {h.details.map((d) => (
                    <div key={d.label} className="break-words">
                      <dt className="inline text-stone-600">{d.label}: </dt>
                      <dd className="inline text-stone-800">
                        {h.action === "changed" ? (
                          <>
                            <span className="text-stone-500">{d.from ?? "empty"}</span>
                            <span aria-label="became"> → </span>
                            <strong className="font-semibold">{d.to ?? "empty"}</strong>
                          </>
                        ) : (d.to ?? d.from)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
