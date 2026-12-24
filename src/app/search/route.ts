import { currentUser } from "@/lib/auth";
import { search } from "@/lib/search";
import { SCOPES, type Scope } from "@/lib/search-types";

/** The search boxes. A POST, so what he types stays out of web addresses and logs. */
export async function POST(req: Request) {
  if (!(await currentUser())) return new Response("Sign in first", { status: 401 });
  const body = (await req.json().catch(() => null)) as { q?: unknown; scope?: unknown } | null;
  if (typeof body?.q !== "string" || typeof body.scope !== "string" || !Object.hasOwn(SCOPES, body.scope)) return new Response("Bad search", { status: 400 });
  return Response.json(await search(body.q, body.scope as Scope), { headers: { "Cache-Control": "private, no-store" } });
}
