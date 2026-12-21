import { money } from "./format";
import type { checks } from "./reports";

export type AttentionItem = { href: string; text: string; tone: "red" | "amber" | "grey" };

/** The dashboard's "Needs attention" list, most urgent (red) first. */
export function attentionItems(c: ReturnType<typeof checks>): AttentionItem[] {
  const items = [
    c.overdueCount ? { href: "/sales?show=unpaid", text: `${c.overdueCount} invoices past their due date`, tone: "red" } : null,
    c.st5Missing ? { href: "/customers", text: `${c.st5Missing} restaurants missing an ST-5 certificate`, tone: "red" } : null,
    c.workersNo1099Info ? { href: "/labor", text: `${c.workersNo1099Info} workers need a 1099 but have no W-9`, tone: "red" } : null,
    c.unpaidCount ? { href: "/sales?show=unpaid", text: `${c.unpaidCount} unpaid invoices (${money(c.unpaidAmount)})`, tone: "amber" } : null,
    c.missingReceipts ? { href: "/expenses?show=missing", text: `${c.missingReceipts} expenses missing a receipt`, tone: "amber" } : null,
    c.unknownCustomer ? { href: "/sales", text: `${c.unknownCustomer} sales with no customer picked`, tone: "amber" } : null,
    c.personalPaid ? { href: "/expenses", text: `${money(c.personalPaid)} of farm costs paid from personal accounts (tell the CPA)`, tone: "grey" } : null,
    c.customersNotSetUp ? { href: "/customers", text: `${c.customersNotSetUp} customers with new-buyer setup still to finish`, tone: "grey" } : null,
  ];
  return items.filter(Boolean) as AttentionItem[];
}

export const pillClass = (tone: AttentionItem["tone"]) => (tone === "red" ? "pill-red" : tone === "amber" ? "pill-amber" : "pill-grey");
