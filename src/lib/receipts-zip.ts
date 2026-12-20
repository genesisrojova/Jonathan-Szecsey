import "server-only";
import JSZip from "jszip";
import { readStoredFileBytes } from "./files";
import type { YearData } from "./reports";
import { receiptFileNames } from "@/app/export/receipts/names";

/** A zip of the receipts attached to a year's records, or one month's (1-12). */
export async function buildReceiptsZip(d: YearData, month: number | null) {
  const all = await receiptFileNames(d);
  // With a month, keep only files whose record date is in that month (names start "kind/YYYY-MM-DD").
  const prefix = month != null ? `${d.year}-${String(month).padStart(2, "0")}-` : null;
  const names = new Map([...all].filter(([, v]) => !prefix || v.zipName.split("/")[1]?.startsWith(prefix)));
  const zip = new JSZip();
  for (const [id, { zipName }] of names) {
    const f = await readStoredFileBytes(id);
    if (f) zip.file(zipName, f.bytes);
  }
  if (names.size === 0) zip.file("README.txt", `No receipts were attached to these ${d.year} records.`);
  const bytes = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
  return { bytes, count: names.size };
}
