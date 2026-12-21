import "server-only";

/**
 * Sends email through Resend (resend.com) when RESEND_API_KEY and EMAIL_FROM are set.
 * EMAIL_FROM must be on a domain verified in Resend, for example "Abundant Harvest <books@yourfarm.com>".
 * Without a domain, "Abundant Harvest <onboarding@resend.dev>" works, but only delivers to the email that owns
 * the Resend account, so create that account with the business Gmail (see README).
 * Without them, the app keeps working: emails are drafted on the phone instead.
 */
export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export type MailAttachment = { filename: string; content: Uint8Array | Buffer };

export async function sendEmail(msg: { to: string[]; subject: string; text: string; replyTo?: string | null; attachments?: MailAttachment[] }) {
  if (!emailConfigured()) return { ok: false as const, error: "Email sending is not set up." };
  const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: msg.to,
      subject: msg.subject,
      text: msg.text,
      reply_to: msg.replyTo || undefined,
      attachments: msg.attachments?.map((a) => ({ filename: a.filename, content: Buffer.from(a.content).toString("base64") })),
    }),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    console.error("sendEmail failed", res.status, detail);
    return { ok: false as const, error: `The email service said no (${res.status}).` };
  }
  return { ok: true as const };
}

/** The app's own address, for links in emails. Never taken from the request, so links can't be pointed elsewhere. */
export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
