import { currentUser } from "@/lib/auth";
import { loadYear } from "@/lib/reports";
import { buildCpaWorkbook } from "@/lib/export";
import { receiptFileNames } from "../receipts/names";

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const year = Number(new URL(req.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Bad year", { status: 400 });
  const d = await loadYear(year);
  const names = await receiptFileNames(d);
  const buf = await buildCpaWorkbook(d, new Map([...names].map(([id, v]) => [id, v.zipName])));
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-CPA-Packet-${year}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
