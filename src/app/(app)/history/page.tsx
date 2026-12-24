import Link from "next/link";
import { Empty, PageHeader } from "@/components/ui";
import { HistoryList } from "@/components/HistoryList";
import { HISTORY_PAGE, SECTIONS, historyEntry, isSection, readHistory } from "@/lib/history";

export const metadata = { title: "History" };

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ section?: string; person?: string; page?: string; entry?: string }> }) {
  const sp = await searchParams;
  if (sp.entry) {
    const id = Number(sp.entry);
    const row = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await historyEntry(id) : null;
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="One change" back={{ href: "/history", label: "All history" }} />
        {row ? <HistoryList rows={[row]} showSection open /> : <Empty>That line isn&apos;t in the history.</Empty>}
      </div>
    );
  }
  const section = isSection(sp.section) ? sp.section : undefined;
  const person = typeof sp.person === "string" && sp.person ? sp.person : undefined;
  const page = Math.min(100000, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const { rows, total, people } = await readHistory({ section, person, page });
  const link = (p: number) => {
    const q = new URLSearchParams();
    if (section) q.set("section", section);
    if (person) q.set("person", person);
    if (p > 1) q.set("page", String(p));
    return `/history?${q}`;
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="History" intro="Everything added, changed or removed in the app: who did it, when, and what it said before. Nothing here can be edited or deleted." back={{ href: "/", label: "Dashboard" }} />
      <form className="mb-4 grid grid-cols-2 items-end gap-3 sm:flex" action="/history">
        <div className="sm:w-52">
          <label className="label" htmlFor="h-section">Section</label>
          <select id="h-section" name="section" defaultValue={section ?? ""} key={section ?? ""} className="input">
            <option value="">Everything</option>
            {Object.entries(SECTIONS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </div>
        <div className="sm:w-52">
          <label className="label" htmlFor="h-person">Who</label>
          <select id="h-person" name="person" defaultValue={person ?? ""} key={person ?? ""} className="input">
            <option value="">Everyone</option>
            {people.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <button className="btn-secondary max-sm:col-span-2">Show</button>
      </form>
      {rows.length ? <HistoryList rows={rows} showSection={!section} /> : <Empty>{total || section || person ? "No changes to show here." : "Nothing yet. Every change from now on is recorded here."}</Empty>}
      {total > HISTORY_PAGE ? (
        <nav aria-label="History pages" className="mt-4 flex items-center justify-between gap-3 text-sm text-stone-600">
          {page > 1 ? <Link href={link(page - 1)} className="btn-secondary">Newer</Link> : <span />}
          <span>{(page - 1) * HISTORY_PAGE + 1} to {Math.min(total, page * HISTORY_PAGE)} of {total}</span>
          {page * HISTORY_PAGE < total ? <Link href={link(page + 1)} className="btn-secondary">Older</Link> : <span />}
        </nav>
      ) : null}
    </div>
  );
}
