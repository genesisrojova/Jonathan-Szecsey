import { getSettings } from "@/lib/reports";
import { lastMonth, monthKey, sendMonthlySummary } from "@/lib/monthly";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Runs on the 2nd of each month (see vercel.json). Vercel sends "Authorization: Bearer <CRON_SECRET>".
 * Emails last month's summary if it's turned on in Settings and wasn't sent already.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const s = await getSettings();
  if (!s.monthlyEmailAuto) return Response.json({ skipped: "turned off in Settings" });
  const { year, month } = lastMonth();
  if (s.monthlyEmailLastSent === monthKey(year, month)) return Response.json({ skipped: `already sent for ${monthKey(year, month)}` });
  const result = await sendMonthlySummary(year, month, null);
  if (!result.ok) {
    console.error("monthly summary not sent:", result.error);
    return Response.json({ error: result.error }, { status: 500 });
  }
  return Response.json({ sent: monthKey(year, month), to: result.to.length });
}
