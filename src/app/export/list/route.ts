import { currentUser } from "@/lib/auth";
import { loadYear, monthOf } from "@/lib/reports";
import { buildListWorkbook, type ListKind } from "@/lib/export";
import { MONTHS } from "@/lib/constants";
import { receiptFileNames } from "../receipts/names";

const KINDS: Record<ListKind, string> = { sales: "Sales", expenses: "Expenses", mileage: "Mileage" };

/** The list on the Sales, Expenses or Mileage page, with the same month and filter, as Excel. */
export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const q = new URL(req.url).searchParams;
  const kind = q.get("kind") as ListKind;
  const year = Number(q.get("year"));
  const monthParam = q.get("month");
  const month = monthParam ? Number(monthParam) - 1 : null;
  const show = q.get("show");
  if (!(kind in KINDS)) return new Response("Bad list", { status: 400 });
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Bad year", { status: 400 });
  if (month != null && (!Number.isInteger(month) || month < 0 || month > 11)) return new Response("Bad month", { status: 400 });

  const d = await loadYear(year);
  const inMonth = (date: string) => month == null || monthOf(date) === month;
  let rows;
  let filterLabel = "";
  if (kind === "sales") {
    rows = d.sales.filter((s) => inMonth(s.date));
    if (show === "unpaid") { rows = rows.filter((s) => !s.datePaid && s.amount > 0); filterLabel = "-Unpaid"; }
  } else if (kind === "expenses") {
    rows = d.expenses.filter((e) => inMonth(e.date));
    if (show === "missing") { rows = rows.filter((e) => !e.fileId); filterLabel = "-Missing-Receipts"; }
  } else {
    rows = d.trips.filter((t) => inMonth(t.date));
  }

  const names = kind === "mileage" ? new Map() : await receiptFileNames(d);
  const buf = await buildListWorkbook(d, kind, rows, new Map([...names].map(([id, v]) => [id, v.zipName])));
  const period = month == null ? String(year) : `${MONTHS[month]}-${year}`;
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-${KINDS[kind]}${filterLabel}-${period}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
