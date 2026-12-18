import { currentUser } from "@/lib/auth";
import { loadYear } from "@/lib/reports";
import { buildMonthWorkbook } from "@/lib/export";
import { MONTHS } from "@/lib/constants";
import { receiptFileNames } from "../receipts/names";

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const q = new URL(req.url).searchParams;
  const year = Number(q.get("year"));
  const month = Number(q.get("month")) - 1;
  if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 0 || month > 11) {
    return new Response("Bad year or month", { status: 400 });
  }
  const d = await loadYear(year);
  const names = await receiptFileNames(d);
  const buf = await buildMonthWorkbook(d, month, new Map([...names].map(([id, v]) => [id, v.zipName])));
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-${MONTHS[month]}-${year}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
