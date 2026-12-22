import "server-only";
import ExcelJS from "exceljs";
import { cpaPacket, customerTotals, monthlySummary, salesTaxSummary, workerTotals, type YearData } from "./reports";
import { MONTHS, EXPENSE_CATEGORIES, EXPENSE_KINDS, SALE_KINDS, withName } from "./constants";

const MONEY = '"$"#,##0.00';

/** File name used for a receipt inside the receipts zip, so the spreadsheet and zip line up. */
export function receiptName(kind: string, date: string, who: string | null | undefined, amount: number, id: number, original: string) {
  const ext = (original.match(/\.(\w+)$/)?.[1] ?? "bin").toLowerCase();
  const slug = (who ?? "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "receipt";
  return `${kind}/${date}_${slug}_${amount.toFixed(2)}_${id}.${ext}`;
}

function sheet(wb: ExcelJS.Workbook, name: string, columns: { header: string; key: string; width?: number; money?: boolean }[], rows: Record<string, unknown>[]) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 16, style: c.money ? { numFmt: MONEY } : {} }));
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0EEDD" } };
  rows.forEach((r) => ws.addRow(r));
  return ws;
}

type Sale = YearData["sales"][number];
type Expense = YearData["expenses"][number];
type Trip = YearData["trips"][number];

/** "Sale", "Credit or refund to customer", or the name he typed. */
const kindOf = (r: { amount: number; kindName: string | null }, kinds: string[]) => (r.amount < 0 ? kinds[1] : (r.kindName ?? kinds[0]));

const expenseLine = (name: string | null) => (name ? (EXPENSE_CATEGORIES.find((c) => c.name === name)?.line ?? "") : "");

/** Bold total row under a list sheet. */
function totalRow(ws: ExcelJS.Worksheet, vals: Record<string, unknown>) {
  const row = ws.addRow(vals);
  row.font = { bold: true };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0EEDD" } };
}

const sum = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;

function salesSheet(wb: ExcelJS.Workbook, d: YearData, rows: Sale[], fileNames: Map<number, string>, withTotal = false) {
  const ws = sheet(
    wb, "Sales",
    [
      { header: "Date delivered", key: "date", width: 13 }, { header: "Invoice #", key: "inv", width: 10 }, { header: "Customer", key: "cust", width: 26 }, { header: "Type", key: "kind", width: 18 },
      { header: "What was sold", key: "desc", width: 36 }, { header: "Income category", key: "cat", width: 22 }, { header: "Taxable?", key: "tax", width: 18 },
      { header: "Amount ($)", key: "amt", money: true, width: 12 }, { header: "Sales tax ($)", key: "st", money: true, width: 12 },
      { header: "Payment method", key: "pm", width: 14 }, { header: "Date paid", key: "paid", width: 12 }, { header: "Invoice file", key: "file", width: 40 }, { header: "Notes", key: "notes", width: 30 },
    ],
    [...rows].reverse().map((r) => ({
      date: r.date, inv: r.invoiceNo, cust: r.customerId ? d.customerById.get(r.customerId)?.name : "", kind: kindOf(r, SALE_KINDS), desc: r.description, cat: withName(r.category, r.categoryName),
      tax: r.taxable, amt: r.amount, st: r.salesTax, pm: r.payMethod, paid: r.amount < 0 ? "Credit" : (r.datePaid ?? "UNPAID"), file: r.fileId ? fileNames.get(r.fileId) : "", notes: r.notes,
    })),
  );
  if (withTotal) totalRow(ws, { date: `Total (${rows.length})`, amt: sum(rows.map((r) => r.amount)), st: sum(rows.map((r) => Number(r.salesTax ?? 0))) });
}

function expensesSheet(wb: ExcelJS.Workbook, d: YearData, rows: Expense[], fileNames: Map<number, string>, withTotal = false) {
  const ws = sheet(
    wb, "Expenses",
    [
      { header: "Date", key: "date", width: 12 }, { header: "Vendor", key: "vendor", width: 24 }, { header: "Type", key: "kind", width: 18 }, { header: "What it was", key: "desc", width: 30 },
      { header: "Category", key: "cat", width: 24 }, { header: "Schedule F line", key: "line", width: 34 }, { header: "Amount ($)", key: "amt", money: true, width: 12 },
      { header: "Paid with", key: "pw", width: 18 }, { header: "Receipt file", key: "file", width: 44 }, { header: "Notes", key: "notes", width: 30 },
    ],
    [...rows].reverse().map((r) => ({
      date: r.date, vendor: r.vendor, kind: kindOf(r, EXPENSE_KINDS), desc: r.description, cat: withName(r.category, r.categoryName), line: expenseLine(r.category), amt: r.amount, pw: r.paidWith,
      file: r.fileId ? fileNames.get(r.fileId) : "MISSING", notes: r.notes,
    })),
  );
  if (withTotal) totalRow(ws, { date: `Total (${rows.length})`, amt: sum(rows.map((r) => r.amount)) });
}

function mileageSheet(wb: ExcelJS.Workbook, rows: Trip[], withTotal = false) {
  const ws = sheet(
    wb, "Mileage",
    [
      { header: "Date", key: "date", width: 12 }, { header: "From", key: "from", width: 18 }, { header: "To", key: "to", width: 30 }, { header: "Purpose", key: "purpose", width: 26 },
      { header: "Miles", key: "miles", width: 8 }, { header: "IRS rate ($/mile)", key: "rate", width: 14 }, { header: "Deduction ($)", key: "ded", money: true, width: 14 },
    ],
    [...rows].reverse().map((t) => ({ date: t.date, from: t.fromPlace, to: t.toPlace, purpose: t.purpose, miles: t.miles, rate: t.rate, ded: t.deduction })),
  );
  if (withTotal) totalRow(ws, { date: `Total (${rows.length})`, miles: sum(rows.map((t) => t.miles)), ded: sum(rows.map((t) => t.deduction ?? 0)) });
}

export type ListKind = "sales" | "expenses" | "mileage";

/** One list (sales, expenses or mileage) as shown on its page, with a total row. */
export async function buildListWorkbook(d: YearData, kind: ListKind, rows: Sale[] | Expense[] | Trip[], fileNames: Map<number, string>) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Abundant Harvest Books";
  if (kind === "sales") salesSheet(wb, d, rows as Sale[], fileNames, true);
  else if (kind === "expenses") expensesSheet(wb, d, rows as Expense[], fileNames, true);
  else mileageSheet(wb, rows as Trip[], true);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function buildCpaWorkbook(d: YearData, fileNames: Map<number, string>) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Abundant Harvest Books";
  const p = cpaPacket(d);
  const s = d.settings;

  // Summary
  const ws = wb.addWorksheet("CPA Summary");
  ws.columns = [{ width: 48 }, { width: 34 }, { width: 18 }];
  const add = (vals: (string | number | null)[], opts?: { bold?: boolean; money?: boolean; fill?: boolean }) => {
    const row = ws.addRow(vals);
    if (opts?.bold) row.font = { bold: true };
    if (opts?.money) row.getCell(3).numFmt = MONEY;
    if (opts?.fill) row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0EEDD" } };
    return row;
  };
  add([`${s.legalName ?? "Abundant Harvest LLC"} - CPA packet for tax year ${d.year}`], { bold: true });
  add([`Prepared ${new Date().toISOString().slice(0, 10)}. Not tax advice: the CPA confirms every tax rule.`]);
  add([]);
  add(["BUSINESS"], { bold: true, fill: true });
  const info: [string, string | null | undefined][] = [
    ["Legal name", s.legalName], ["Date the LLC was formed", s.formedOn], ["EIN", s.ein], ["Address", s.address],
    ["Georgia sales tax number", s.salesTaxNumber], ["Sales tax filing frequency", s.salesTaxFrequency],
    ["GATE card number", s.gateCardNumber], ["GATE card expires", s.gateCardExpires], ["Business bank", s.bankName],
    ["Checking (last 4)", s.checkingLast4], ["Business card (last 4)", s.cardLast4], ["Apps used to get paid", s.paymentApps],
  ];
  info.forEach(([k, v]) => add([k, v ?? ""]));
  add([]);
  add(["Schedule F line", "Category", "Year total ($)"], { bold: true, fill: true });
  add(["INCOME"], { bold: true });
  p.incomeLines.forEach((l) => add([l.line, l.name, l.total], { money: true }));
  if (p.uncatIn) add(["Needs a category (fix before sending)", "", p.uncatIn], { money: true });
  add(["Total income", "", p.totalIncome], { bold: true, money: true });
  add(["EXPENSES"], { bold: true });
  p.expenseLines.forEach((l) => add([l.line, l.name, l.total], { money: true }));
  if (p.uncatOut) add(["Needs a category (fix before sending)", "", p.uncatOut], { money: true });
  add(["Total expenses", "", p.totalExpenses], { bold: true, money: true });
  add(["Net farm profit (before depreciation)", "", p.netProfit], { bold: true, money: true });
  add([]);
  add(["OTHER NUMBERS FOR THE CPA"], { bold: true, fill: true });
  p.other.forEach((o) => add([o.label, "", o.value], { money: o.money }));
  add(["Workers who need a 1099-NEC", p.workers1099.map((w) => `${w.name} (${w.paid.toFixed(2)})`).join(", ") || "None"]);
  add([]);
  add(["RATES THE APP USED (placeholders for the CPA to confirm)"], { bold: true, fill: true });
  add(["Self-employment tax rate", String(s.seTaxRate)]);
  add(["Federal income tax rate (rough guess)", String(s.federalRate)]);
  add(["Georgia income tax rate", String(s.stateRate)]);
  add(["1099 threshold per worker", String(s.threshold1099)]);
  d.rates.forEach((r) => add([`IRS mileage rate from ${r.startsOn}`, `${r.ratePerMile} per mile`, r.source ?? ""]));

  salesSheet(wb, d, d.sales, fileNames);
  expensesSheet(wb, d, d.expenses, fileNames);
  mileageSheet(wb, d.trips);
  sheet(
    wb, "Equipment",
    [
      { header: "Item", key: "item", width: 26 }, { header: "Date bought", key: "date", width: 12 }, { header: "Cost ($)", key: "cost", money: true, width: 12 },
      { header: "Seller", key: "seller", width: 20 }, { header: "Paid with", key: "pw", width: 18 }, { header: "New or used", key: "nu", width: 10 },
      { header: "Receipt file", key: "file", width: 44 }, { header: "Date sold or retired", key: "ret", width: 14 }, { header: "Sold for ($)", key: "sold", money: true, width: 12 }, { header: "Notes", key: "notes", width: 30 },
    ],
    [...d.equipment].reverse().map((e) => ({
      item: e.item, date: e.dateBought, cost: e.cost, seller: e.seller, pw: e.paidWith, nu: e.newOrUsed, file: e.fileId ? fileNames.get(e.fileId) : "MISSING",
      ret: e.dateRetired, sold: e.soldFor, notes: e.notes,
    })),
  );
  sheet(
    wb, "Labor",
    [
      { header: "Date", key: "date", width: 12 }, { header: "Worker", key: "w", width: 22 }, { header: "Work done", key: "desc", width: 34 },
      { header: "Amount ($)", key: "amt", money: true, width: 12 }, { header: "Paid with", key: "pw", width: 18 },
    ],
    [...d.labor].reverse().map((l) => ({ date: l.date, w: l.workerId ? d.workerById.get(l.workerId)?.name : "", desc: l.description, amt: l.amount, pw: l.paidWith })),
  );
  sheet(
    wb, "Workers & 1099",
    [
      { header: "Worker", key: "name", width: 22 }, { header: "Contact", key: "contact", width: 24 }, { header: "W-9 on file?", key: "w9", width: 12 },
      { header: "W-9 file", key: "file", width: 40 }, { header: `Paid in ${d.year} ($)`, key: "paid", money: true, width: 14 }, { header: "1099-NEC needed?", key: "need", width: 18 },
    ],
    workerTotals(d).map((w) => ({ name: w.name, contact: w.contact, w9: w.w9OnFile, file: w.fileId ? fileNames.get(w.fileId) : "", paid: w.paid, need: w.needs1099 ? "Yes - by Jan 31" : "No" })),
  );
  sheet(
    wb, "Customers",
    [
      { header: "Customer", key: "name", width: 26 }, { header: "Type", key: "type", width: 14 }, { header: "Terms", key: "terms", width: 16 },
      { header: "Buys to resell?", key: "resell", width: 12 }, { header: "ST-5 on file?", key: "st5", width: 12 }, { header: "ST-5 date", key: "st5d", width: 12 },
      { header: "ST-5 file", key: "file", width: 40 }, { header: `Sales ${d.year} ($)`, key: "sales", money: true, width: 14 }, { header: "Unpaid ($)", key: "unpaid", money: true, width: 12 },
    ],
    customerTotals(d).map((c) => ({
      name: c.name, type: c.type, terms: c.terms, resell: c.buysToResell, st5: c.st5OnFile, st5d: c.st5Date, file: c.st5FileId ? fileNames.get(c.st5FileId) : "", sales: c.salesTotal, unpaid: c.unpaid,
    })),
  );
  const st = salesTaxSummary(d);
  sheet(
    wb, "Sales tax",
    [
      { header: "Month", key: "m", width: 10 }, { header: "All sales ($)", key: "all", money: true }, { header: "Taxable ($)", key: "tax", money: true },
      { header: "Resale / exempt ($)", key: "ex", money: true, width: 18 }, { header: "Tax collected ($)", key: "col", money: true }, { header: "Return due", key: "due", width: 12 },
    ],
    [
      ...st.months.map((m, i) => ({ m: MONTHS[i], all: m.all, tax: m.taxable, ex: m.exempt, col: m.collected, due: m.due })),
      { m: "Year", all: st.year.all, tax: st.year.taxable, ex: st.year.exempt, col: st.year.collected, due: "" },
    ],
  );
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/** One month's records and totals, for the monthly close. */
export async function buildMonthWorkbook(d: YearData, month: number, fileNames: Map<number, string>) {
  const inMonth = (date: string) => Number(date.slice(5, 7)) - 1 === month;
  const m = monthlySummary(d);
  const label = `${MONTHS[month]} ${d.year}`;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Abundant Harvest Books";

  const ws = wb.addWorksheet("Summary");
  ws.columns = [{ width: 44 }, { width: 18 }];
  const add = (vals: (string | number | null)[], opts?: { bold?: boolean; money?: boolean; fill?: boolean }) => {
    const row = ws.addRow(vals);
    if (opts?.bold) row.font = { bold: true };
    if (opts?.money) row.getCell(2).numFmt = MONEY;
    if (opts?.fill) row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0EEDD" } };
  };
  add([`${d.settings.legalName ?? "Abundant Harvest LLC"} - ${label} summary`], { bold: true });
  add([`Prepared ${new Date().toISOString().slice(0, 10)}`]);
  add([]);
  add(["MONEY IN", ""], { bold: true, fill: true });
  m.income.filter((r) => r.months[month]).forEach((r) => add([r.name, r.months[month]], { money: true }));
  add(["Total money in", m.totalIn[month]], { bold: true, money: true });
  add(["MONEY OUT", ""], { bold: true, fill: true });
  m.expense.filter((r) => r.months[month]).forEach((r) => add([r.name, r.months[month]], { money: true }));
  add(["Total money out", m.totalOut[month]], { bold: true, money: true });
  add(["Profit", m.profit[month]], { bold: true, money: true });
  add(["Rough tax set-aside (placeholder rates)", m.setAside[month]], { money: true });
  add(["Equipment bought (not in profit)", m.equipmentByMonth[month]], { money: true });
  add([]);
  add(["YEAR TO DATE", ""], { bold: true, fill: true });
  const ytd = (a: number[]) => Math.round(a.slice(0, month + 1).reduce((x, y) => x + y, 0) * 100) / 100;
  add(["Money in", ytd(m.totalIn)], { money: true });
  add(["Money out", ytd(m.totalOut)], { money: true });
  add(["Profit", ytd(m.profit)], { money: true });
  add([]);
  add(["CHECKS", ""], { bold: true, fill: true });
  const sales = d.sales.filter((s) => inMonth(s.date));
  const expenses = d.expenses.filter((e) => inMonth(e.date));
  add(["Unpaid invoices from this month", sales.filter((s) => !s.datePaid && s.amount > 0).length]);
  add(["Expenses missing a receipt", expenses.filter((e) => !e.fileId).length]);
  add(["Expenses paid from personal accounts ($)", expenses.filter((e) => e.paidWith?.startsWith("Personal")).reduce((a, e) => a + e.amount, 0)], { money: true });

  sheet(
    wb, "Sales",
    [
      { header: "Date", key: "date", width: 12 }, { header: "Invoice #", key: "inv", width: 10 }, { header: "Customer", key: "cust", width: 26 },
      { header: "What was sold", key: "desc", width: 34 }, { header: "Category", key: "cat", width: 20 }, { header: "Amount ($)", key: "amt", money: true, width: 12 },
      { header: "Date paid", key: "paid", width: 12 },
    ],
    [...sales].reverse().map((r) => ({ date: r.date, inv: r.invoiceNo, cust: r.customerId ? d.customerById.get(r.customerId)?.name : "", desc: r.description, cat: withName(r.category, r.categoryName), amt: r.amount, paid: r.amount < 0 ? "Credit" : (r.datePaid ?? "UNPAID") })),
  );
  sheet(
    wb, "Expenses",
    [
      { header: "Date", key: "date", width: 12 }, { header: "Vendor", key: "vendor", width: 24 }, { header: "What it was", key: "desc", width: 30 },
      { header: "Category", key: "cat", width: 24 }, { header: "Amount ($)", key: "amt", money: true, width: 12 }, { header: "Paid with", key: "pw", width: 18 },
      { header: "Receipt", key: "file", width: 40 },
    ],
    [...expenses].reverse().map((r) => ({ date: r.date, vendor: r.vendor, desc: r.description, cat: withName(r.category, r.categoryName), amt: r.amount, pw: r.paidWith, file: r.fileId ? fileNames.get(r.fileId) ?? "attached" : "MISSING" })),
  );
  sheet(
    wb, "Mileage",
    [{ header: "Date", key: "date", width: 12 }, { header: "To", key: "to", width: 30 }, { header: "Purpose", key: "purpose", width: 26 }, { header: "Miles", key: "miles", width: 8 }, { header: "Deduction ($)", key: "ded", money: true, width: 14 }],
    d.trips.filter((t) => inMonth(t.date)).reverse().map((t) => ({ date: t.date, to: t.toPlace, purpose: t.purpose, miles: t.miles, ded: t.deduction })),
  );
  sheet(
    wb, "Labor",
    [{ header: "Date", key: "date", width: 12 }, { header: "Worker", key: "w", width: 22 }, { header: "Work done", key: "desc", width: 34 }, { header: "Amount ($)", key: "amt", money: true, width: 12 }],
    d.labor.filter((l) => inMonth(l.date)).reverse().map((l) => ({ date: l.date, w: l.workerId ? d.workerById.get(l.workerId)?.name : "", desc: l.description, amt: l.amount })),
  );
  return Buffer.from(await wb.xlsx.writeBuffer());
}
