import { currentUser } from "@/lib/auth";
import { buildInvoicePdf, invoiceFileName, loadInvoice } from "@/lib/invoice";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const inv = await loadInvoice(id);
  if (!inv) return new Response("Not found", { status: 404 });
  const bytes = await buildInvoicePdf(inv);
  const download = new URL(req.url).searchParams.get("download") === "1";
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${invoiceFileName(inv)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
