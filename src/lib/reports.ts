import "server-only";
import { and, asc, desc, gte, lte, eq } from "drizzle-orm";
import { cache } from "react";
import { cookies } from "next/headers";
import { db, schema } from "@/db";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PERSONAL_PAID_WITH } from "./constants";
import { todayISO } from "./format";
import { findEmail } from "./email";

export async function getSettings() {
  const [row] = await db.select().from(schema.businessInfo).where(eq(schema.businessInfo.id, 1));
  if (row) return row;
  const [created] = await db.insert(schema.businessInfo).values({ id: 1 }).returning();
  return created;
}

export type Settings = Awaited<ReturnType<typeof getSettings>>;

/** The year being viewed: picked in the header, or the tax year from Settings. */
export async function getYear(settings?: Settings) {
  const c = (await cookies()).get("ah_year")?.value;
  const n = Number(c);
  if (Number.isInteger(n) && n > 2000 && n < 2100) return n;
  return (settings ?? (await getSettings())).taxYear;
}

export const monthOf = (d: string) => Number(d.slice(5, 7)) - 1;
const r2 = (n: number) => Math.round(n * 100) / 100;

export async function getMileageRates() {
  return db.select().from(schema.mileageRates).orderBy(asc(schema.mileageRates.startsOn));
}

export function rateFor(date: string, rates: { startsOn: string; ratePerMile: number }[]) {
  let rate: number | null = null;
  for (const r of rates) if (r.startsOn <= date) rate = r.ratePerMile;
  return rate;
}

/** Shared by the page and the bell, so each request reads the year once. */
export const loadYear = cache(async (year: number) => {
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [sales, expenses, trips, equipment, labor, customers, workers, rates, settings] = await Promise.all([
    db.select().from(schema.sales).where(and(gte(schema.sales.date, from), lte(schema.sales.date, to))).orderBy(desc(schema.sales.date), desc(schema.sales.id)),
    db.select().from(schema.expenses).where(and(gte(schema.expenses.date, from), lte(schema.expenses.date, to))).orderBy(desc(schema.expenses.date), desc(schema.expenses.id)),
    db.select().from(schema.mileage).where(and(gte(schema.mileage.date, from), lte(schema.mileage.date, to))).orderBy(desc(schema.mileage.date), desc(schema.mileage.id)),
    db.select().from(schema.equipment).where(and(gte(schema.equipment.dateBought, from), lte(schema.equipment.dateBought, to))).orderBy(desc(schema.equipment.dateBought)),
    db.select().from(schema.laborPayments).where(and(gte(schema.laborPayments.date, from), lte(schema.laborPayments.date, to))).orderBy(desc(schema.laborPayments.date), desc(schema.laborPayments.id)),
    db.select().from(schema.customers).orderBy(asc(schema.customers.name)),
    db.select().from(schema.workers).orderBy(asc(schema.workers.name)),
    getMileageRates(),
    getSettings(),
  ]);
  const customerById = new Map(customers.map((c) => [c.id, c]));
  const workerById = new Map(workers.map((w) => [w.id, w]));
  const tripsWithRate = trips.map((t) => {
    const rate = rateFor(t.date, rates);
    return { ...t, rate, deduction: rate == null ? null : r2(t.miles * rate) };
  });
  return { year, settings, sales, expenses, trips: tripsWithRate, equipment, labor, customers, workers, customerById, workerById, rates };
});

export type YearData = Awaited<ReturnType<typeof loadYear>>;

const zeros = () => Array<number>(12).fill(0);
const sum = (a: number[]) => r2(a.reduce((x, y) => x + y, 0));

export function monthlySummary(d: YearData) {
  const income = new Map<string, number[]>();
  for (const c of INCOME_CATEGORIES) income.set(c.name, zeros());
  income.set("Uncategorized sales", zeros());
  for (const s of d.sales) {
    const key = s.category && income.has(s.category) ? s.category : "Uncategorized sales";
    income.get(key)![monthOf(s.date)] += s.amount;
  }

  const expense = new Map<string, number[]>();
  for (const c of EXPENSE_CATEGORIES) expense.set(c.name, zeros());
  expense.set("Uncategorized expenses", zeros());
  for (const e of d.expenses) {
    const key = e.category && expense.has(e.category) ? e.category : "Uncategorized expenses";
    expense.get(key)![monthOf(e.date)] += e.amount;
  }
  const mileage = zeros();
  for (const t of d.trips) if (t.deduction) mileage[monthOf(t.date)] += t.deduction;
  expense.set("Mileage deduction", mileage);
  const labor = zeros();
  for (const l of d.labor) labor[monthOf(l.date)] += l.amount;
  expense.set("Paid help (from Labor)", labor);

  const totalIn = zeros();
  income.forEach((m) => m.forEach((v, i) => (totalIn[i] += v)));
  const totalOut = zeros();
  expense.forEach((m) => m.forEach((v, i) => (totalOut[i] += v)));
  const profit = totalIn.map((v, i) => r2(v - totalOut[i]));
  const equipmentByMonth = zeros();
  for (const e of d.equipment) equipmentByMonth[monthOf(e.dateBought)] += e.cost;

  const s = d.settings;
  const setAsideRate = s.seTaxRate * 0.9235 + s.federalRate + s.stateRate;
  const yearProfit = sum(profit);
  // Per month: set aside only on a profitable month. The year figure uses the full-year profit,
  // so losing months offset good ones there.
  const setAside = profit.map((p) => r2(Math.max(0, p) * setAsideRate));

  return {
    income: [...income.entries()].map(([name, months]) => ({ name, months, total: sum(months) })),
    expense: [...expense.entries()].map(([name, months]) => ({ name, months, total: sum(months) })),
    totalIn,
    totalOut,
    profit,
    setAside,
    setAsideRate,
    yearIn: sum(totalIn),
    yearOut: sum(totalOut),
    yearProfit,
    yearSetAside: r2(Math.max(0, yearProfit) * setAsideRate),
    equipmentByMonth,
    yearEquipment: sum(equipmentByMonth),
  };
}

export function unpaidSales(d: YearData) {
  return d.sales.filter((s) => !s.datePaid && s.amount > 0);
}

/** What the customer still owes on an open invoice: its total less any credits taken off it. */
export function amountOwed(s: { id: number; amount: number }, d: YearData) {
  const credits = d.sales.filter((c) => c.amount < 0 && c.creditOnSaleId === s.id).reduce((a, c) => a + c.amount, 0);
  return r2(Math.max(0, s.amount + credits));
}

/** Sales already paid, after any credits taken off them. Matches Money in, which also leaves out sales tax. */
export function salesPaid(d: YearData) {
  return r2(d.sales.filter((s) => s.datePaid && s.amount > 0).reduce((a, s) => a + amountOwed(s, d), 0));
}

export type SaleStatus =
  | { state: "credit" }
  | { state: "paid"; on: string }
  | { state: "overdue"; days: number }
  | { state: "due"; on: string; days: number }
  | { state: "open"; days: number };

/**
 * Where a sale stands. With a due date (from the customer's terms), it is overdue the day after.
 * Without one, it shows how long it has been open, and turns red after 30 days.
 */
export function saleStatus(s: { amount: number; date: string; dueDate: string | null; datePaid: string | null }, today = todayISO()): SaleStatus {
  if (s.amount < 0) return { state: "credit" };
  if (s.datePaid) return { state: "paid", on: s.datePaid };
  if (s.dueDate) {
    if (s.dueDate < today) return { state: "overdue", days: daysBetween(s.dueDate, new Date(today + "T00:00:00")) };
    return { state: "due", on: s.dueDate, days: daysBetween(today, new Date(s.dueDate + "T00:00:00")) };
  }
  const days = daysBetween(s.date, new Date(today + "T00:00:00"));
  return days > 30 ? { state: "overdue", days: days - 30 } : { state: "open", days };
}

export type CustomerSetup = { done: number; total: number; missing: string[] };

/** The new-buyer checklist: what's still to do before (or soon after) the first delivery. */
export function customerSetup(c: {
  type: string | null;
  phoneEmail: string | null;
  billingEmail: string | null;
  terms: string | null;
  deliveryDay: string | null;
  vendorFormDone: string | null;
  w9Sent: string | null;
  insuranceCert: string | null;
  buysToResell: string | null;
  st5OnFile: string | null;
}): CustomerSetup {
  const ok = (v: string | null) => v === "Yes" || v === "Not needed";
  const items: [string, boolean][] = [
    ["customer email", !!(findEmail(c.billingEmail) || findEmail(c.phoneEmail))],
    ["payment terms", !!c.terms],
    ["delivery day", !!c.deliveryDay],
    ["their vendor form", ok(c.vendorFormDone)],
    ["your W-9 to them", ok(c.w9Sent)],
    ["insurance certificate", ok(c.insuranceCert)],
  ];
  if (c.type === "Restaurant") items.push(["ST-5 (or buys to resell = No)", c.buysToResell === "No" || c.st5OnFile === "Yes"]);
  return { done: items.filter(([, v]) => v).length, total: items.length, missing: items.filter(([, v]) => !v).map(([k]) => k) };
}

export function daysBetween(from: string, to: Date = new Date()) {
  const a = new Date(from + "T00:00:00");
  return Math.max(0, Math.floor((to.getTime() - a.getTime()) / 86400000));
}

export function st5Missing(c: { type: string | null; buysToResell: string | null; st5OnFile: string | null }) {
  return c.type === "Restaurant" && c.buysToResell === "Yes" && c.st5OnFile !== "Yes";
}

export function checks(d: YearData) {
  const unpaid = unpaidSales(d);
  return {
    unpaidAmount: r2(unpaid.reduce((a, s) => a + amountOwed(s, d), 0)),
    unpaidCount: unpaid.length,
    overdueCount: unpaid.filter((s) => saleStatus(s).state === "overdue").length,
    customersNotSetUp: d.customers.filter((c) => customerSetup(c).missing.length > 0).length,
    missingReceipts: d.expenses.filter((e) => !e.fileId).length,
    personalPaid: r2(d.expenses.filter((e) => e.paidWith && PERSONAL_PAID_WITH.includes(e.paidWith)).reduce((a, e) => a + e.amount, 0)),
    unknownCustomer: d.sales.filter((s) => !s.customerId).length,
    st5Missing: d.customers.filter(st5Missing).length,
    workersNo1099Info: workerTotals(d).filter((w) => w.needs1099 && w.w9OnFile !== "Yes").length,
  };
}

export function workerTotals(d: YearData) {
  const totals = new Map<number, number>();
  for (const l of d.labor) if (l.workerId) totals.set(l.workerId, (totals.get(l.workerId) ?? 0) + l.amount);
  return d.workers.map((w) => {
    const paid = r2(totals.get(w.id) ?? 0);
    return { ...w, paid, needs1099: paid >= d.settings.threshold1099 };
  });
}

export function customerTotals(d: YearData) {
  return d.customers.map((c) => {
    const mine = d.sales.filter((s) => s.customerId === c.id);
    return {
      ...c,
      salesTotal: r2(mine.reduce((a, s) => a + s.amount, 0)),
      unpaid: r2(mine.filter((s) => !s.datePaid && s.amount > 0).reduce((a, s) => a + amountOwed(s, d), 0)),
    };
  });
}

/** 20th of the month after the period ends (Georgia DOR's usual due date). CPA to confirm. */
export function salesTaxDue(year: number, lastMonthIndex: number) {
  const m = lastMonthIndex + 1; // next month (0-based) -> 1..12, 12 rolls to next year
  const y = m === 12 ? year + 1 : year;
  const mm = String((m % 12) + 1).padStart(2, "0");
  return `${y}-${mm}-20`;
}

export function salesTaxSummary(d: YearData) {
  const months = Array.from({ length: 12 }, (_, i) => ({ all: 0, taxable: 0, exempt: 0, collected: 0, due: salesTaxDue(d.year, i) }));
  for (const s of d.sales) {
    const m = months[monthOf(s.date)];
    m.all += s.amount;
    if (s.taxable === "Yes - taxable") m.taxable += s.amount;
    else m.exempt += s.amount;
    m.collected += s.salesTax ?? 0;
  }
  const quarters = [0, 1, 2, 3].map((q) => {
    const ms = months.slice(q * 3, q * 3 + 3);
    return {
      all: r2(ms.reduce((a, m) => a + m.all, 0)),
      taxable: r2(ms.reduce((a, m) => a + m.taxable, 0)),
      exempt: r2(ms.reduce((a, m) => a + m.exempt, 0)),
      collected: r2(ms.reduce((a, m) => a + m.collected, 0)),
      due: salesTaxDue(d.year, q * 3 + 2),
    };
  });
  const year = {
    all: r2(months.reduce((a, m) => a + m.all, 0)),
    taxable: r2(months.reduce((a, m) => a + m.taxable, 0)),
    exempt: r2(months.reduce((a, m) => a + m.exempt, 0)),
    collected: r2(months.reduce((a, m) => a + m.collected, 0)),
    due: salesTaxDue(d.year, 11).replace(/-\d\d-20$/, "-01-20"),
  };
  return { months: months.map((m) => ({ ...m, all: r2(m.all), taxable: r2(m.taxable), exempt: r2(m.exempt), collected: r2(m.collected) })), quarters, year };
}

export function cpaPacket(d: YearData) {
  const m = monthlySummary(d);
  const incomeLines = INCOME_CATEGORIES.map((c) => ({ line: c.line, name: c.name, total: m.income.find((x) => x.name === c.name)!.total }));
  const uncatIn = m.income.find((x) => x.name === "Uncategorized sales")!.total;
  const expenseLines = [
    ...EXPENSE_CATEGORIES.map((c) => ({ line: c.line, name: c.name, total: m.expense.find((x) => x.name === c.name)!.total })),
    { line: "Line 22 - Labor hired", name: "Labor (paid help)", total: m.expense.find((x) => x.name === "Paid help (from Labor)")!.total },
    { line: "Line 10 - Car and truck (mileage method)", name: "Mileage deduction", total: m.expense.find((x) => x.name === "Mileage deduction")!.total },
  ];
  const uncatOut = m.expense.find((x) => x.name === "Uncategorized expenses")!.total;
  const st = salesTaxSummary(d);
  const c = checks(d);
  return {
    incomeLines,
    uncatIn,
    expenseLines,
    uncatOut,
    totalIncome: m.yearIn,
    totalExpenses: m.yearOut,
    netProfit: m.yearProfit,
    other: [
      { label: "Total business miles", value: r2(d.trips.reduce((a, t) => a + t.miles, 0)), money: false },
      { label: "Equipment bought this year ($)", value: m.yearEquipment, money: true },
      { label: "Paid help total ($)", value: r2(d.labor.reduce((a, l) => a + l.amount, 0)), money: true },
      { label: "Farm costs paid from personal accounts ($)", value: c.personalPaid, money: true },
      { label: "Sales tax collected ($)", value: st.year.collected, money: true },
      { label: "Unpaid invoices at year end ($)", value: c.unpaidAmount, money: true },
    ],
    workers1099: workerTotals(d).filter((w) => w.needs1099),
  };
}

export async function upcomingDeadlines(days = 30) {
  const today = todayISO();
  const until = new Date(new Date(today + "T12:00:00Z").getTime() + days * 86400000).toISOString().slice(0, 10);
  const rows = await db.select().from(schema.deadlines).where(lte(schema.deadlines.dueDate, until)).orderBy(asc(schema.deadlines.dueDate));
  return rows.filter((r) => r.status !== "Done" && r.status !== "Not needed").map((r) => ({ ...r, overdue: !!r.dueDate && r.dueDate < today }));
}
