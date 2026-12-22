import Link from "next/link";
import type { AttentionItem } from "@/lib/attention";
import { Art } from "./Art";
import { Icon } from "./Icon";

const LOOK = {
  red: { icon: "bg-clay-50 text-clay-700", word: "Urgent" },
  amber: { icon: "bg-wheat-50 text-wheat-700", word: "Soon" },
  grey: { icon: "bg-soil-50 text-stone-600", word: "When you can" },
};
const ICON: Record<string, string> = { "/sales": "sales", "/customers": "customers", "/labor": "labor", "/expenses": "expenses" };

/** The "Needs attention" rows. Each one opens the page where it gets fixed.
 *  `short` keeps it to two on a phone so the overview fits one screen. */
export function AttentionList({ items, short }: { items: AttentionItem[]; short?: boolean }) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-4 py-2">
        <Art name="sun" className="h-14 w-14" />
        <p className="text-[15px] text-stone-600">All clear. Nothing needs fixing.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-soil-100">
      {items.map((t) => (
        <li key={t.text} className={short ? "max-lg:nth-[n+3]:hidden" : undefined}>
          <Link href={t.href} className="group flex min-h-13 items-center gap-3 py-1.5">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${LOOK[t.tone].icon}`}>
              <Icon name={ICON[t.href.split("?")[0]] ?? "deadlines"} className="h-5 w-5" />
            </span>
            <span className="sr-only">{LOOK[t.tone].word}: </span>
            <span className="flex-1 text-[15px] leading-snug text-stone-800 group-hover:text-leaf-900">{t.text}</span>
            <Icon name="chevron" className="h-3.5 w-3.5 shrink-0 text-stone-400 group-hover:text-leaf-700" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
