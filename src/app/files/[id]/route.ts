import { currentUser } from "@/lib/auth";
import { readStoredFile } from "@/lib/files";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const { id } = await params;
  const f = await readStoredFile(Number(id));
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(f.body as BodyInit, {
    headers: {
      "Content-Type": f.meta.contentType,
      "Content-Disposition": `inline; filename="${f.meta.fileName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
