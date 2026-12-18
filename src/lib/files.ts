import "server-only";
import { put, get, del } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ALLOWED = /^(image\/(jpeg|png|webp|heic|heif|gif)|application\/pdf)$/;

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80) || "file";
}

/** Saves an uploaded receipt / document and returns its id, or null when no file was chosen. */
export async function saveUpload(file: FormDataEntryValue | null, folder: string): Promise<number | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("That file is over 4 MB. Take the photo again or shrink the PDF.");
  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED.test(contentType)) throw new Error("Receipts must be a photo (JPG, PNG, HEIC) or a PDF.");

  const fileName = safeName(file.name);
  if (useBlob()) {
    const blob = await put(`${folder}/${fileName}`, file, {
      access: "private",
      addRandomSuffix: true,
      contentType,
    });
    const [row] = await db
      .insert(schema.files)
      .values({ fileName, contentType, size: file.size, blobPathname: blob.pathname })
      .returning({ id: schema.files.id });
    return row.id;
  }
  const data = Buffer.from(await file.arrayBuffer());
  const [row] = await db
    .insert(schema.files)
    .values({ fileName, contentType, size: file.size, data })
    .returning({ id: schema.files.id });
  return row.id;
}

export async function readStoredFile(id: number) {
  const [row] = await db.select().from(schema.files).where(eq(schema.files.id, id));
  if (!row) return null;
  if (row.blobPathname) {
    const result = await get(row.blobPathname, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return { meta: row, body: result.stream as ReadableStream };
  }
  if (!row.data) return null;
  return { meta: row, body: new Uint8Array(row.data) };
}

export async function readStoredFileBytes(id: number): Promise<{ name: string; bytes: Buffer } | null> {
  const f = await readStoredFile(id);
  if (!f) return null;
  const bytes = Buffer.from(await new Response(f.body).arrayBuffer());
  return { name: f.meta.fileName, bytes };
}

export async function deleteStoredFile(id: number | null | undefined) {
  if (!id) return;
  const [row] = await db.select({ p: schema.files.blobPathname }).from(schema.files).where(eq(schema.files.id, id));
  if (!row) return;
  if (row.p && useBlob()) {
    try {
      await del(row.p);
    } catch {}
  }
  await db.delete(schema.files).where(eq(schema.files.id, id));
}
