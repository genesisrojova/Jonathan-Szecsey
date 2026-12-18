import JSZip from "jszip";
import { currentUser } from "@/lib/auth";
import { loadYear } from "@/lib/reports";
import { readStoredFileBytes } from "@/lib/files";
import { receiptFileNames } from "./names";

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
  const all = await receiptFileNames(d);
  // With a month, keep only files whose record date is in that month (names start "kind/YYYY-MM-DD").
  const prefix = month != null ? `${year}-${String(month).padStart(2, "0")}-` : null;
  const names = new Map([...all].filter(([, v]) => !prefix || v.zipName.split("/")[1]?.startsWith(prefix)));
  const zip = new JSZip();
  for (const [id, { zipName }] of names) {
    const f = await readStoredFileBytes(id);
    if (f) zip.file(zipName, f.bytes);
  }
  if (names.size === 0) zip.file("README.txt", `No receipts were attached to these ${year} records.`);
  const buf = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
  return new Response(buf as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-Receipts-${year}${month != null ? `-${String(month).padStart(2, "0")}` : ""}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
