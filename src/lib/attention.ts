import { money } from "./format";
import type { checks } from "./reports";

const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export type AttentionItem = { href: string; text: string; tone: "red" | "amber" | "grey" };

/** The dashboard's "Needs attention" list, most urgent (red) first. */
export function attentionItems(c: ReturnType<typeof checks>, twoStep: boolean): AttentionItem[] {
  const items = [
    c.overdueCount ? { href: "/sales?show=unpaid", text: n(c.overdueCount, "invoice past its due date", "invoices past their due date"), tone: "red" } : null,
    c.st5Missing ? { href: "/customers", text: n(c.st5Missing, "restaurant missing an ST-5 certificate", "restaurants missing an ST-5 certificate"), tone: "red" } : null,
    c.workersNo1099Info ? { href: "/labor", text: n(c.workersNo1099Info, "worker needs a 1099 but has no W-9", "workers need a 1099 but have no W-9"), tone: "red" } : null,
    twoStep ? null : { href: "/settings#two-step", text: "Protect your login: ask for a code on new devices", tone: "amber" },
    c.unpaidCount ? { href: "/sales?show=unpaid", text: `${n(c.unpaidCount, "unpaid invoice", "unpaid invoices")} (${money(c.unpaidAmount)})`, tone: "amber" } : null,
    c.missingReceipts ? { href: "/expenses?show=missing", text: n(c.missingReceipts, "expense missing a receipt", "expenses missing a receipt"), tone: "amber" } : null,
    c.unknownCustomer ? { href: "/sales", text: n(c.unknownCustomer, "sale with no customer picked", "sales with no customer picked"), tone: "amber" } : null,
    c.personalPaid ? { href: "/expenses", text: `${money(c.personalPaid)} of farm costs paid from personal accounts (tell the CPA)`, tone: "grey" } : null,
    c.customersNotSetUp ? { href: "/customers", text: n(c.customersNotSetUp, "customer with new-buyer setup still to finish", "customers with new-buyer setup still to finish"), tone: "grey" } : null,
  ];
  return items.filter(Boolean) as AttentionItem[];
}

const ICON: Record<string, string> = { "/sales": "sales", "/customers": "customers", "/labor": "labor", "/expenses": "expenses", "/settings": "settings" };

/** The icon of the page an item opens. */
export const attentionIcon = (href: string) => ICON[href.split(/[?#]/)[0]] ?? "deadlines";
