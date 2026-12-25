import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { NAV } from "@/components/nav-items";
import { CHECKLIST_STATUS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, MONTHS, withName } from "./constants";
import { fmtDate, historyTime, money, todayISO } from "./format";
import { PLAYBOOK } from "./playbook";
import { cpaPacket, getMileageRates, getSettings, getYear, loadYear, saleStatus, salesTaxDue } from "./reports";
import { FOLD_FROM, FOLD_TO, escapeRegex, matches, parseQuery, type Term } from "./search-text";
import { stockLabel, stockLevels, type StockLevel } from "./stock";
import type { Scope, SearchGroup, SearchItem } from "./search-types";

/** The most entries sent for one group. The count and total still cover everything found. */
const MOST = 40;

const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A date as he might type it: June 3 2027, 6/3/2027, 06/03/2027, 2027-06-03. */
const day = (col: SQL) => sql`to_char(${col}, 'FMMonth FMDD YYYY FMMM/FMDD/YYYY MM/DD/YYYY YYYY-MM-DD')`;
/** Dates that aren't the entry's own day. No month name, so "June" finds what happened in June. */
const otherDay = (col: SQL) => sql`to_char(${col}, 'FMMM/FMDD/YYYY MM/DD/YYYY')`;
const digits = (col: SQL) => sql`regexp_replace(${col}, '\\D', '', 'g')`;

type Row = Record<string, unknown> & { n: number; total: number | null };

type Source = {
  key: string;
  title: string;
  icon: string;
  /** Words that just name this kind of entry, so "invoice 1001" or "expenses June" work. */
  words: string[];
  from: SQL;
  text: SQL;
  columns: SQL;
  order: SQL;
  /** The entry's name. Entries where it matches come first. */
  name?: SQL;
  sum?: SQL;
  total?: (n: number) => string;
  item: (r: Row) => SearchItem;
};

const s = (v: unknown) => (v == null ? "" : String(v));
const join = (...v: unknown[]) => v.map(s).filter(Boolean).join(" · ");
const inTotal = (n: number) => `${money(n)} in total`;

/** `today` is an ISO date. `stock` is what is left of each item. */
const sources = (today: string, stock: Map<number, StockLevel>): Record<string, Source> => ({
  customers: {
    key: "customers", title: "Customers", icon: "customers", words: ["customer", "buyer"],
    from: sql`customers t left join files f on f.id = t.st5_file_id`,
    text: sql`t.name, t.type, t.contact, t.phone_email, ${digits(sql`t.phone_email`)}, t.billing_email, t.pay_method, t.terms, t.delivery_day, t.drop_off, t.notes, f.file_name, ${otherDay(sql`t.st5_date`)},
      case when t.st5_on_file = 'Yes' then 'ST-5 ST5 on file' when t.buys_to_resell = 'Yes' then 'missing ST-5 ST5' end`,
    columns: sql`t.id, t.name, t.type, t.contact, t.phone_email, t.billing_email, t.terms, t.delivery_day, t.notes`,
    order: sql`t.name`, name: sql`t.name`,
    item: (r) => ({
      href: `/edit/customers/${r.id}`, title: s(r.name),
      lines: [join(r.type, r.contact, r.phone_email, r.billing_email), join(r.terms, r.delivery_day && `Delivery ${r.delivery_day}`), s(r.notes)],
    }),
  },
  sales: {
    key: "sales", title: "Sales", icon: "sales", words: ["sale", "sold", "invoice", "order"],
    from: sql`sales t left join customers c on c.id = t.customer_id left join files f on f.id = t.file_id`,
    text: sql`t.invoice_no, c.name, c.contact, t.kind_name, t.description, t.category, t.category_name, t.taxable, abs(t.amount), nullif(abs(t.sales_tax), 0), t.pay_method, t.notes, f.file_name,
      ${day(sql`t.date`)}, ${otherDay(sql`t.due_date`)}, ${otherDay(sql`t.date_paid`)},
      (select string_agg(concat_ws(' ', i.item, i.unit), ' ') from sale_items i where i.sale_id = t.id),
      case when t.amount < 0 then 'credit refund'
        when t.date_paid is not null then 'paid'
        when coalesce(t.due_date, t.date + 30) < ${today}::date then 'unpaid owes owed overdue late past due'
        else 'unpaid owes owed due' end`,
    columns: sql`t.id, t.date::text, t.invoice_no, t.due_date::text, t.date_paid::text, t.amount::float8, t.description, t.kind_name, t.notes, c.name as customer`,
    order: sql`t.date desc, t.id desc`, sum: sql`t.amount`, total: inTotal,
    item: (r) => {
      const st = saleStatus({ amount: r.amount as number, date: s(r.date), dueDate: r.due_date as string | null, datePaid: r.date_paid as string | null }, today);
      return {
        href: `/edit/sales/${r.id}`, date: s(r.date), title: s(r.customer) || s(r.kind_name) || "No customer picked", amount: money(r.amount as number),
        lines: [join(fmtDate(s(r.date)), r.invoice_no && `Invoice ${r.invoice_no}`), s(r.description), s(r.notes)],
        pill:
          st.state === "credit" ? { text: "Credit", tone: "grey" }
          : st.state === "paid" ? { text: `Paid ${fmtDate(st.on)}`, tone: "green" }
          : st.state === "overdue" ? { text: `Overdue ${st.days} ${st.days === 1 ? "day" : "days"}`, tone: "red" }
          : { text: st.state === "due" ? `Due ${fmtDate(st.on)}` : "Unpaid", tone: "amber" },
      };
    },
  },
  expenses: {
    key: "expenses", title: "Expenses", icon: "expenses", words: ["expense", "purchase", "bought", "spent", "spend"],
    from: sql`expenses t left join files f on f.id = t.file_id`,
    text: sql`t.vendor, t.kind_name, t.description, t.category, t.category_name, abs(t.amount), t.paid_with, t.notes, f.file_name, ${day(sql`t.date`)},
      case when t.amount < 0 then 'refund' end, case when t.file_id is null then 'missing receipt' else 'receipt' end`,
    columns: sql`t.id, t.date::text, t.vendor, t.description, t.category, t.category_name, t.amount::float8, t.paid_with, t.file_id, t.notes`,
    order: sql`t.date desc, t.id desc`, sum: sql`t.amount`, total: inTotal,
    item: (r) => ({
      href: `/edit/expenses/${r.id}`, date: s(r.date), title: s(r.vendor) || s(r.description) || "Expense", amount: money(r.amount as number),
      lines: [join(fmtDate(s(r.date)), r.vendor && r.description), join(withName(r.category as string | null, r.category_name as string | null), r.paid_with), s(r.notes)],
      pill: r.file_id ? undefined : { text: "Missing receipt", tone: "amber" },
    }),
  },
  mileage: {
    key: "mileage", title: "Mileage", icon: "mileage", words: ["mileage", "mile", "trip", "drove", "drive"],
    from: sql`mileage t`,
    text: sql`t.from_place, t.to_place, t.purpose, t.miles, t.notes, ${day(sql`t.date`)}`,
    columns: sql`t.id, t.date::text, t.from_place, t.to_place, t.purpose, t.miles::float8, t.notes`,
    order: sql`t.date desc, t.id desc`, sum: sql`t.miles`, total: (n) => `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} miles in total`,
    item: (r) => ({
      href: `/edit/mileage/${r.id}`, date: s(r.date), title: s(r.purpose) || s(r.to_place) || "Trip", amount: `${r.miles} mi`,
      lines: [fmtDate(s(r.date)), [r.from_place, r.to_place].filter(Boolean).join(" to "), s(r.notes)],
    }),
  },
  equipment: {
    key: "equipment", title: "Equipment", icon: "equipment", words: ["equipment"],
    from: sql`equipment t left join files f on f.id = t.file_id`,
    text: sql`t.item, t.seller, t.cost, t.paid_with, t.new_or_used, t.sold_for, t.notes, f.file_name, ${day(sql`t.date_bought`)}, ${otherDay(sql`t.date_retired`)},
      case when t.date_retired is not null then 'sold retired' end, case when t.file_id is null then 'missing receipt' else 'receipt' end`,
    columns: sql`t.id, t.item, t.date_bought::text, t.cost::float8, t.seller, t.new_or_used, t.date_retired::text, t.file_id, t.notes`,
    order: sql`t.date_bought desc, t.id desc`, sum: sql`t.cost`, total: inTotal,
    item: (r) => ({
      href: `/edit/equipment/${r.id}`, date: s(r.date_bought), title: s(r.item), amount: money(r.cost as number),
      lines: [join(`Bought ${fmtDate(s(r.date_bought))}`, r.seller, r.new_or_used), r.date_retired ? `Sold or retired ${fmtDate(s(r.date_retired))}` : "", s(r.notes)],
      pill: r.file_id ? undefined : { text: "Missing receipt", tone: "amber" },
    }),
  },
  workers: {
    key: "workers", title: "Workers", icon: "labor", words: ["worker", "labor"],
    from: sql`workers t left join files f on f.id = t.file_id`,
    text: sql`t.name, t.contact, ${digits(sql`t.contact`)}, t.notes, f.file_name, case when t.w9_on_file = 'Yes' then 'W-9 W9 on file' else 'missing W-9 W9' end`,
    columns: sql`t.id, t.name, t.contact, t.w9_on_file, t.notes`,
    order: sql`t.name`, name: sql`t.name`,
    item: (r) => ({
      href: `/edit/workers/${r.id}`, title: s(r.name), lines: [s(r.contact), s(r.notes)],
      pill: r.w9_on_file === "Yes" ? { text: "W-9 on file", tone: "green" } : { text: "No W-9", tone: "amber" },
    }),
  },
  labor: {
    key: "labor", title: "Labor payments", icon: "labor", words: ["labor", "payment", "help"],
    from: sql`labor_payments t left join workers w on w.id = t.worker_id`,
    text: sql`w.name, t.description, t.amount, t.paid_with, t.notes, ${day(sql`t.date`)}`,
    columns: sql`t.id, t.date::text, t.description, t.amount::float8, t.paid_with, t.notes, w.name as worker`,
    order: sql`t.date desc, t.id desc`, sum: sql`t.amount`, total: inTotal,
    item: (r) => ({
      href: `/edit/labor/${r.id}`, date: s(r.date), title: s(r.worker) || "No worker picked", amount: money(r.amount as number),
      lines: [join(fmtDate(s(r.date)), r.paid_with), s(r.description), s(r.notes)],
    }),
  },
  prices: {
    key: "prices", title: "Prices & inventory", icon: "prices", words: ["price", "item", "list", "inventory", "stock"],
    from: sql`prices t`,
    text: sql`t.item, t.unit, t.price, t.season, t.notes, case when t.niche = 'Yes' then 'niche' end`,
    columns: sql`t.id, t.item, t.unit, t.price::float8, t.season, t.niche, t.notes`,
    order: sql`t.item`, name: sql`t.item`,
    item: (r) => ({
      href: `/edit/prices/${r.id}`, title: s(r.item), amount: r.price == null ? undefined : `${money(r.price as number)}${r.unit ? ` / ${r.unit}` : ""}`,
      lines: [join(stock.get(r.id as number)?.counted && stockLabel(stock.get(r.id as number), r.unit as string | null).text, r.season, r.niche === "Yes" ? "Niche" : null), s(r.notes)],
    }),
  },
  deadlines: {
    key: "deadlines", title: "Deadlines", icon: "deadlines", words: ["deadline", "due"],
    from: sql`deadlines t`,
    text: sql`t.what, t.who, t.status, t.notes, ${day(sql`t.due_date`)}, ${otherDay(sql`t.done_on`)}, case when t.applies = 'Ask CPA' then 'ask CPA' end,
      case when t.due_date is null then 'recurring' when t.due_date < ${today}::date and coalesce(t.status, '') not in ('Done', 'Not needed') then 'late overdue' end`,
    columns: sql`t.id, t.due_date::text, t.what, t.who, t.status, t.notes`,
    order: sql`t.due_date asc nulls last, t.id`,
    item: (r) => {
      const open = r.status !== "Done" && r.status !== "Not needed";
      const late = open && !!r.due_date && s(r.due_date) < today;
      return {
        href: `/edit/deadlines/${r.id}`, date: (r.due_date as string | null) ?? null, title: s(r.what),
        lines: [join(r.due_date ? `Due ${fmtDate(s(r.due_date))}` : "Recurring", r.who), s(r.notes)],
        pill: late ? { text: "Late", tone: "red" } : { text: s(r.status) || "Not started", tone: r.status === "Done" ? "green" : "grey" },
      };
    },
  },
});

/** What changed and who did it. On Home only, after everything else: it is how a removed entry is found again. */
const HISTORY: Source = {
  key: "history", title: "History", icon: "history", words: ["history", "change", "changed", "changes"],
  from: sql`history t`,
  text: sql`t.user_name, t.action, t.kind, t.title, ${day(sql`(t.at at time zone 'America/New_York')`)}, (select string_agg(concat_ws(' ', x->>'label', x->>'from', x->>'to'), ' ') from jsonb_array_elements(t.details) x)`,
  columns: sql`t.id, t.at, t.user_name, t.action, t.kind, t.title`,
  order: sql`t.at desc, t.id desc`,
  item: (r) => ({
    href: `/history?entry=${r.id}`, title: s(r.title),
    lines: [`${s(r.action).replace(/^./, (c) => c.toUpperCase())} ${s(r.kind)} by ${s(r.user_name)}, ${historyTime(new Date(r.at as string))}`],
  }),
};

function condition(text: SQL, terms: Term[]) {
  return sql.join(
    terms.map((t) => (t.at ? sql`${text} ~ ${`\\m${escapeRegex(t.text)}${t.at === "whole" ? "\\M" : ""}`}` : sql`strpos(${text}, ${t.text}) > 0`)),
    sql` and `,
  );
}

const folded = (text: SQL) => sql`translate(lower(concat_ws(' ', ${text})), ${FOLD_FROM}::text, ${FOLD_TO}::text)`;

async function searchSource(src: Source, terms: Term[]): Promise<SearchGroup | null> {
  // "sales magnolia" looks for Magnolia among sales. Just "sales" lists the latest ones.
  const rest = terms.filter((t) => !src.words.includes(t.text));
  const named = src.name && rest.length ? sql`(${condition(folded(src.name), rest)}) desc, ` : sql``;
  const res = await db.execute<Row>(sql`
    select ${src.columns}, (count(*) over ())::int as n, ${src.sum ? sql`(sum(${src.sum}) over ())::float8` : sql`null::float8`} as total
    from ${src.from}
    ${rest.length ? sql`where ${condition(folded(src.text), rest)}` : sql``}
    order by ${named}${src.order} limit ${MOST}`);
  const [first] = res.rows;
  if (!first) return null;
  return {
    key: src.key, title: src.title, icon: src.icon, count: first.n,
    total: src.total && first.n > 1 && first.total != null ? src.total(first.total) : undefined,
    items: res.rows.map((r) => tidy(src.item(r))),
  };
}

const tidy = (i: SearchItem): SearchItem => ({ ...i, lines: i.lines?.filter(Boolean) });

/** Entries that aren't in a table of their own: picks the ones that match. */
function pick(key: string, title: string, icon: string, terms: Term[], entries: (SearchItem & { text: string })[]): SearchGroup | null {
  const found = entries.filter((e) => matches(e.text, terms));
  if (!found.length) return null;
  const named = (e: SearchItem) => (matches(e.title, terms) ? 0 : 1);
  const items = found.sort((a, b) => named(a) - named(b)).slice(0, MOST).map(({ text: _, ...i }) => tidy(i));
  return { key, title, icon, count: found.length, items };
}

const PAGE_WORDS: Record<string, string> = {
  "/": "home overview",
  "/sales": "invoice delivery order unpaid credit",
  "/expenses": "receipt purchase cost",
  "/mileage": "trip miles IRS rate",
  "/equipment": "tractor truck cooler tools",
  "/labor": "worker help 1099 W-9 W9 payroll",
  "/customers": "restaurant chef buyer ST-5 ST5",
  "/prices": "price list item produce stock left harvest count",
  "/sales-tax": "Georgia return filing",
  "/deadlines": "due date reminder",
  "/cpa": "tax packet Schedule F accountant year end",
  "/playbook": "help guide how to",
  "/settings": "password theme dark business info",
};

function searchPages(terms: Term[]) {
  const pages = [
    ...NAV.flatMap((g) => g.items).map((i) => ({ href: i.href, title: i.label, text: `${i.label} ${PAGE_WORDS[i.href] ?? ""}` })),
    { href: "/dashboard/months", title: "Month by month", text: "Month by month monthly profit compare" },
    { href: "/dashboard/to-do", title: "To-do & email", text: "To-do todo needs attention email monthly summary" },
    { href: "/history", title: "History", text: "History changes changed removed deleted who when activity log" },
  ];
  return pick("pages", "Pages", "dashboard", terms, pages);
}

function searchPlaybook(terms: Term[]) {
  return pick(
    "playbook", "Playbook", "playbook", terms,
    PLAYBOOK.flatMap((t) => [
      { href: `/playbook/${t.key}`, title: t.title, lines: [t.what], text: `${t.title} ${t.short} ${t.what} ${t.when}` },
      ...t.steps.map((st) => ({ href: `/playbook/${t.key}#${st.shot}`, title: st.title, lines: [t.title, st.text], text: `${t.title} ${st.title} ${st.text}` })),
      ...t.goodToKnow.map((g) => ({ href: `/playbook/${t.key}#good-to-know`, title: g, lines: [`${t.title} · Good to know`], text: `${t.title} ${g}` })),
    ]),
  );
}

async function searchSettings(terms: Term[]) {
  const [b, users] = await Promise.all([getSettings(), db.execute<{ name: string; email: string }>(sql`select name, email from users order by id`)]);
  const field = (id: string, label: string, value: unknown, words = "") => {
    const v = s(value);
    return { href: `/settings#${id}`, title: label, lines: [v || "Not filled in yet"], text: `${label} ${v} ${v.replace(/\D/g, "")} ${words}` };
  };
  return pick("settings", "Settings", "settings", terms, [
    field("formedOn", "Date the LLC was formed", fmtDate(b.formedOn)),
    field("ein", "EIN (federal tax ID)", b.ein),
    field("address", "Business address", b.address),
    field("phone", "Phone", b.phone, "business number"),
    field("email", "Business email", b.email),
    field("salesTaxNumber", "Georgia sales tax number", b.salesTaxNumber),
    field("salesTaxFrequency", "Sales tax filing frequency", b.salesTaxFrequency),
    field("gateCardNumber", "GATE card number", b.gateCardNumber, "agriculture exemption"),
    field("gateCardExpires", "GATE card expires", fmtDate(b.gateCardExpires)),
    field("bankName", "Business bank", b.bankName),
    field("checkingLast4", "Checking account (last 4 digits)", b.checkingLast4, "bank"),
    field("cardLast4", "Business card (last 4 digits)", b.cardLast4, "bank"),
    field("paymentApps", "Apps used to get paid", b.paymentApps),
    ...cpaFields("/settings", b),
    field("pastPenalties", "Penalties paid last time", b.pastPenalties),
    field("bookkeeperEmail", "Email for monthly summaries", b.bookkeeperEmail),
    field("taxYear", "Tax year", b.taxYear),
    field("threshold1099", "1099 threshold per worker", money(b.threshold1099)),
    field("seTaxRate", "Self-employment tax rate", b.seTaxRate),
    field("federalRate", "Federal income tax rate", b.federalRate),
    field("stateRate", "Georgia income tax rate", b.stateRate),
    { href: "/settings#theme", title: "Theme", lines: ["Light or dark"], text: "Theme light dark colors mode" },
    { href: "/settings#two-step", title: "Two-step sign-in", lines: ["Codes on new devices, backup codes, a new or lost phone"], text: "Two-step sign-in 2 step authenticator backup code new lost phone security" },
    { href: "/settings#people", title: "People who can sign in", lines: [users.rows.map((u) => u.name).join(", ")], text: `People who can sign in login invite user ${users.rows.map((u) => `${u.name} ${u.email}`).join(" ")}` },
    { href: "/settings#people", title: "Password and recovery code", lines: ["Change your password, or make a recovery code"], text: "Password change reset recovery code" },
  ]);
}

function cpaFields(page: string, b: Awaited<ReturnType<typeof getSettings>>) {
  return ([["cpaName", "CPA name", b.cpaName], ["cpaFirm", "CPA firm", b.cpaFirm], ["cpaPhone", "CPA phone", b.cpaPhone], ["cpaEmail", "CPA email", b.cpaEmail]] as const).map(([id, label, v]) => ({
    href: `${page}#${id}`, title: label, lines: [v || "Not filled in yet"], text: `${label} ${v ?? ""} ${(v ?? "").replace(/\D/g, "")} accountant`,
  }));
}

async function searchRates(terms: Term[]) {
  const rates = await getMileageRates();
  return pick("rates", "IRS mileage rates", "mileage", terms, rates.map((r) => ({
    href: "/mileage#rates", title: `$${r.ratePerMile} a mile`, lines: [`From ${fmtDate(r.startsOn)}`, s(r.source)], text: `IRS mileage rate ${r.ratePerMile} ${r.source ?? ""} ${fmtDate(r.startsOn)}`,
  })));
}

/** One line per sales tax period that has sales or a filing, in the periods the Sales tax page shows. */
async function searchSalesTax(terms: Term[], viewed: number) {
  const [b, sales, filings] = await Promise.all([
    getSettings(),
    db.execute<{ y: number; m: number; amount: number; tax: number }>(sql`
      select extract(year from date)::int as y, extract(month from date)::int as m, sum(amount)::float8 as amount, sum(coalesce(sales_tax, 0))::float8 as tax from sales group by 1, 2`),
    db.execute<{ year: number; period: string; filed_on: string | null; paid: number | null; confirmation: string | null }>(sql`
      select year, period, filed_on::text, paid::float8, confirmation from sales_tax_filings where filed_on is not null or paid is not null or confirmation is not null`),
  ]);
  const quarterly = b.salesTaxFrequency === "Quarterly" || b.salesTaxFrequency === "Annual";
  const found = new Map<string, { year: number; period: string; amount: number; tax: number; filing?: (typeof filings.rows)[number] }>();
  const at = (year: number, period: string) => {
    const k = `${year}-${period}`;
    if (!found.has(k)) found.set(k, { year, period, amount: 0, tax: 0 });
    return found.get(k)!;
  };
  for (const r of sales.rows) {
    const p = at(r.y, quarterly ? `Q${Math.ceil(r.m / 3)}` : String(r.m).padStart(2, "0"));
    p.amount += r.amount;
    p.tax += r.tax;
  }
  // Only periods the page shows, so every result can be opened.
  for (const f of filings.rows) if (f.period.startsWith("Q") === quarterly) at(f.year, f.period).filing = f;
  const entries = [...found.values()].sort((a, c) => c.year - a.year || c.period.localeCompare(a.period)).map((p) => {
    const q = p.period.startsWith("Q") ? Number(p.period[1]) : null;
    const last = q ? q * 3 - 1 : Number(p.period) - 1;
    const name = q ? `Quarter ${q} (${MONTHS[last - 2]} to ${MONTHS[last]})` : LONG_MONTHS[last];
    const months = q ? LONG_MONTHS.slice(last - 2, last + 1).join(" ") : "";
    const f = p.filing;
    const due = fmtDate(salesTaxDue(p.year, last));
    return {
      href: `/sales-tax#p-${p.period}`, year: p.year === viewed ? undefined : p.year, title: `${name} ${p.year}`, amount: money(p.amount),
      lines: [`${money(p.tax)} tax collected · Return due ${due}`, f ? join(f.filed_on && `Filed ${fmtDate(f.filed_on)}`, f.paid != null && `Paid ${money(f.paid)}`, f.confirmation && `Confirmation ${f.confirmation}`) : ""],
      pill: f?.filed_on ? ({ text: "Filed", tone: "green" } as const) : undefined,
      text: `sales tax return period ${name} ${months} ${p.year} ${p.period} ${due} ${p.amount.toFixed(2)} ${p.tax.toFixed(2)} ${f ? `filed ${f.paid?.toFixed(2) ?? ""} ${f.confirmation ?? ""} ${fmtDate(f.filed_on)}` : "not filed"}`,
    };
  });
  return pick("salesTax", "Sales tax", "salesTax", terms, entries);
}

async function searchCpa(terms: Term[], viewed: number, scope: Scope) {
  const list = await db.execute<{ id: number; year: number; item: string; status: string | null }>(sql`select id, year, item, status from cpa_checklist order by year desc, sort_order, id`);
  const docs = pick("cpaDocs", "CPA document checklist", "cpa", terms, list.rows.map((r) => ({
    href: `/cpa#doc-${r.id}`, year: r.year === viewed ? undefined : r.year, title: r.item, lines: [`${r.year} checklist`],
    pill: { text: r.status ?? CHECKLIST_STATUS[0], tone: r.status === "Included" ? "green" : "grey" } as const,
    text: `CPA document checklist ${r.item} ${r.status ?? ""} ${r.year}`,
  })));

  const labels = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map((c) => `${c.name} ${c.line}`).concat(["Labor (paid help) Line 22 - Labor hired", "Mileage deduction Line 10 - Car and truck (mileage method)", "Total income", "Total expenses", "Net farm profit"]);
  const textOf = (l: string) => `${l} Schedule F tax category ${viewed}`;
  let lines: SearchGroup | null = null;
  // Adding up the year is the slow part, so only do it when a line matches.
  if (labels.some((l) => matches(textOf(l), terms))) {
    const p = cpaPacket(await loadYear(viewed));
    lines = pick("cpaLines", `Tax totals for ${viewed}`, "cpa", terms, [
      ...[...p.incomeLines, ...p.expenseLines].map((l) => ({ href: "/cpa#schedule-f", title: l.name, lines: [`Schedule F, ${l.line}`], amount: money(l.total), text: textOf(`${l.name} ${l.line}`) })),
      ...([["Total income", p.totalIncome], ["Total expenses", p.totalExpenses], ["Net farm profit", p.netProfit]] as const).map(([title, n]) => ({ href: "/cpa#schedule-f", title, amount: money(n), text: textOf(title) })),
    ]);
  }
  // On Home these are already found under Settings.
  const contact = scope === "cpa" ? pick("cpaContact", "Your CPA", "cpa", terms, cpaFields("/cpa", await getSettings())) : null;
  return [contact, lines, docs];
}

const TABLES_IN: Partial<Record<Scope, string[]>> = {
  sales: ["sales"],
  expenses: ["expenses"],
  mileage: ["mileage"],
  equipment: ["equipment"],
  labor: ["workers", "labor"],
  customers: ["customers"],
  prices: ["prices"],
  deadlines: ["deadlines"],
};

/** Looks through every year, not just the one picked at the top. Every word typed has to match. */
export async function search(q: string, scope: Scope): Promise<SearchGroup[]> {
  const terms = parseQuery(q);
  if (!terms.length) return [];
  const has = (k: Scope) => scope === "all" || scope === k;
  const viewed = await getYear();
  const tables = sources(todayISO(), has("prices") ? await stockLevels() : new Map());
  const keys = scope === "all" ? Object.keys(tables) : (TABLES_IN[scope] ?? []);
  const found = await Promise.all([
    scope === "all" ? searchPages(terms) : null,
    ...keys.map((k) => searchSource(tables[k], terms)),
    has("mileage") ? searchRates(terms) : null,
    has("salesTax") ? searchSalesTax(terms, viewed) : null,
    has("cpa") ? searchCpa(terms, viewed, scope) : null,
    has("settings") ? searchSettings(terms) : null,
    has("playbook") ? searchPlaybook(terms) : null,
    scope === "all" ? searchSource(HISTORY, terms) : null,
  ]);
  return found.flat().filter((g) => g != null);
}
