import { currentUser } from "@/lib/auth";
import { loadYear } from "@/lib/reports";
import { buildReceiptsZip } from "@/lib/receipts-zip";

export const maxDuration = 60;

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const q = new URL(req.url).searchParams;
  const year = Number(q.get("year"));
  const monthParam = q.get("month");
  const month = monthParam ? Number(monthParam) : null;
  if (month != null && (!Number.isInteger(month) || month < 1 || month > 12)) return new Response("Bad month", { status: 400 });
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Bad year", { status: 400 });
  const d = await loadYear(year);
  const { bytes } = await buildReceiptsZip(d, month);
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-Receipts-${year}${month != null ? `-${String(month).padStart(2, "0")}` : ""}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
