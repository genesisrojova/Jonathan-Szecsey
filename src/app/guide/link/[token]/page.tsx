import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { startGuideLink, workingGuideLink } from "@/lib/guide-access";

/** Jonathan's link to the playbook web page. A page and not a route, so that signing in from the link ends up on /guide itself. */
export default async function GuideLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const user = await requireUser();
  const link = await workingGuideLink();
  // Anyone else signed in can already open the page, and must not start his days.
  if (user.owner && link?.token === (await params).token) await startGuideLink(link.id);
  redirect("/guide");
}
