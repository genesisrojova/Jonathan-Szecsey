import Link from "next/link";
import { attentionIcon, type AttentionItem } from "@/lib/attention";
import { Icon } from "./Icon";

const LOOK = {
  red: { icon: "bg-clay-50 text-clay-700", word: "Urgent" },
  amber: { icon: "bg-wheat-50 text-wheat-700", word: "Soon" },
  grey: { icon: "bg-soil-50 text-stone-600", word: "When you can" },
};

/** The "Needs attention" buttons. Each one opens the page where it gets fixed.
 *  `short` keeps it to three on a phone so the overview fits one screen. */
export function AttentionList({ items, short }: { items: AttentionItem[]; short?: boolean }) {
  if (items.length === 0) {
    return <p className="py-2 text-sm text-stone-600">All clear. Nothing needs fixing.</p>;
  }
  return (
    <ul className={short ? "grid gap-2 lg:grid-cols-2 lg:gap-3" : "space-y-2"}>
      {items.map((t) => (
        <li key={t.text} className={short ? "max-lg:nth-[n+4]:hidden" : undefined}>
          <Link href={t.href} className="group flex min-h-13 items-center gap-3 rounded-xl border border-soil-300 bg-surface px-2.5 py-1.5 transition-[background-color,border-color,transform] duration-150 hover:border-stone-400 hover:bg-soil-50 active:scale-[0.99]">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${LOOK[t.tone].icon}`}>
              <Icon name={attentionIcon(t.href)} className="h-5 w-5" />
            </span>
            <span className="sr-only">{LOOK[t.tone].word}: </span>
            <span className="flex-1 text-sm leading-snug text-stone-800 group-hover:text-leaf-900">{t.text}</span>
            <Icon name="chevron" className="h-3.5 w-3.5 shrink-0 text-stone-400 group-hover:text-leaf-700" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
