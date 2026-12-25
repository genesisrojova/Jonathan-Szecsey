import "server-only";
import { cache } from "react";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { attentionItems, attentionIcon } from "./attention";
import { fmtDate, historyTime, money, todayISO } from "./format";
import { changesToSee, sentence } from "./history";
import { itemsWithStock } from "./stock";
import { withUnit } from "./stock-units";
import { checks, getYear, loadYear, upcomingDeadlines } from "./reports";

export type Notice = { key: string; href: string; icon: string; text: string; note?: string; tone: "red" | "amber" | "grey" };
export type NoticeGroup = {
  title: string;
  items: Notice[];
  /** How many there are, when only the newest are listed. */
  total?: number;
  /** Other people's changes: the newest one listed. "Mark as seen" clears it and everything before it. */
  seenUpTo?: number;
};

/** Invoices show here once they are overdue or due within this many days. */
const INVOICE_DAYS = 7;
const GATE_CARD_DAYS = 60;

const daysTo = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);

function when(days: number) {
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days === -1) return "1 day late";
  return days < 0 ? `${-days} days late` : `Due in ${days} days`;
}

/** Everything Jonathan needs to know, for the bell: what other people changed, what is due, who owes him, what is running low, and what to fix. Each one goes away once it is dealt with. */
export const getNotifications = cache(async (twoStep: boolean, owner: boolean): Promise<NoticeGroup[]> => {
  const today = todayISO();
  const year = await getYear();
  const [d, deadlines, invoices, changes, items] = await Promise.all([
    loadYear(year),
    upcomingDeadlines(30),
    // Any year, so an old invoice isn't forgotten when a new year is picked. Without a due date it counts as late after 30 days.
    db.execute<{ id: number; invoice_no: string | null; customer: string | null; due: string; owed: number }>(sql`
      select * from (
        select t.id, t.invoice_no, c.name as customer, coalesce(t.due_date, t.date + 30)::text as due,
          (t.amount + coalesce((select sum(k.amount) from sales k where k.credit_on_sale_id = t.id and k.amount < 0), 0))::float8 as owed
        from sales t left join customers c on c.id = t.customer_id
        where t.date_paid is null and t.amount > 0 and coalesce(t.due_date, t.date + 30) <= ${today}::date + ${INVOICE_DAYS}::int
      ) x where owed > 0 order by due, id`),
    changesToSee({ owner }),
    itemsWithStock(),
  ]);

  const due: Notice[] = deadlines.map((x) => ({
    key: `d${x.id}`, href: `/edit/deadlines/${x.id}`, icon: "deadlines", text: x.what,
    note: `${when(daysTo(x.dueDate!, today))} · ${fmtDate(x.dueDate)}`, tone: x.overdue ? "red" : "amber",
  }));
  const card = d.settings.gateCardExpires;
  if (card && daysTo(card, today) <= GATE_CARD_DAYS) {
    const gone = card < today;
    due.push({ key: "gate", href: "/settings#gateCardExpires", icon: "settings", text: gone ? "Your GATE card has expired" : "Your GATE card expires soon", note: `${gone ? "Expired" : "Expires"} ${fmtDate(card)}`, tone: gone ? "red" : "amber" });
  }

  const owed: Notice[] = invoices.rows.map((s) => ({
    key: `s${s.id}`, href: `/edit/sales/${s.id}`, icon: "sales", text: `${s.customer ?? "A customer"} owes you ${money(s.owed)}`,
    note: [s.invoice_no && `Invoice ${s.invoice_no}`, when(daysTo(s.due, today))].filter(Boolean).join(" · "), tone: s.due < today ? "red" : "amber",
  }));

  // Late invoices are already listed one by one above.
  const fix: Notice[] = attentionItems(checks(d), twoStep).filter((t) => !(t.tone === "red" && t.href.startsWith("/sales"))).map((t) => ({ key: t.text, href: t.href, icon: attentionIcon(t.href), text: t.text, tone: t.tone }));

  const others: Notice[] = changes.rows.map((h) => ({ key: `h${h.id}`, href: `/history?entry=${h.id}`, icon: "history", text: sentence(h), note: `${h.title} · ${historyTime(h.at)}`, tone: "amber" }));

  const stock: Notice[] = items.filter((p) => p.stock.low || p.stock.unitChanged).map((p) => {
    const left = p.stock.left ?? 0;
    const at = p.lowAt ? `You asked to be told at ${withUnit(p.lowAt, p.unit)}` : "Add a harvest or count it again";
    const [text, note] =
      p.stock.unitChanged ? [`Count your ${p.item} again`, "Its unit was changed"]
      : left < 0 ? [`You sold more ${p.item} than you counted`, `${withUnit(-left, p.unit)} too many · Count it again`]
      : left === 0 ? [`${p.item}: none left`, at]
      : [`${p.item}: only ${withUnit(left, p.unit)} left`, at];
    return { key: `p${p.id}`, href: `/edit/prices/${p.id}`, icon: "prices", text, note, tone: left > 0 || p.stock.unitChanged ? "amber" : "red" };
  });

  return [
    { title: "Changes by other people", items: others, total: changes.total, seenUpTo: changes.rows[0]?.id },
    { title: "Running low", items: stock },
    { title: "Coming up", items: due },
    { title: "Money owed to you", items: owed },
    { title: `To finish for ${year}`, items: fix },
  ].filter((g) => g.items.length);
});
