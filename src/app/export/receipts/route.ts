import JSZip from "jszip";
import { currentUser } from "@/lib/auth";
import { loadYear } from "@/lib/reports";
import { readStoredFileBytes } from "@/lib/files";
import { receiptFileNames } from "./names";

export const maxDuration = 60;

export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const year = Number(new URL(req.url).searchParams.get("year"));
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return new Response("Bad year", { status: 400 });
  const d = await loadYear(year);
  const names = await receiptFileNames(d);
  const zip = new JSZip();
  for (const [id, { zipName }] of names) {
    const f = await readStoredFileBytes(id);
    if (f) zip.file(zipName, f.bytes);
  }
  if (names.size === 0) zip.file("README.txt", `No receipts were attached to ${year} records.`);
  const buf = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
  return new Response(buf as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="Abundant-Harvest-Receipts-${year}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
