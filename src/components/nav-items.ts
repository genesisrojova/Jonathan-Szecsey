import type { NavGroup } from "./NavLinks";

export const NAV: NavGroup[] = [
  { items: [{ href: "/", label: "Dashboard", icon: "dashboard" }] },
  {
    title: "Record",
    items: [
      { href: "/sales", label: "Sales", icon: "sales", match: ["sales"] },
      { href: "/expenses", label: "Expenses", icon: "expenses", match: ["expenses"] },
      { href: "/mileage", label: "Mileage", icon: "mileage", match: ["mileage"] },
      { href: "/equipment", label: "Equipment", icon: "equipment", match: ["equipment"] },
      { href: "/labor", label: "Labor", icon: "labor", match: ["labor", "workers"] },
    ],
  },
  {
    title: "Buyers",
    items: [
      { href: "/customers", label: "Customers", icon: "customers", match: ["customers"] },
      { href: "/prices", label: "Price list", icon: "prices", match: ["prices"] },
    ],
  },
  {
    title: "Taxes",
    items: [
      { href: "/sales-tax", label: "Sales tax", icon: "salesTax" },
      { href: "/deadlines", label: "Deadlines", icon: "deadlines", match: ["deadlines"] },
      { href: "/cpa", label: "CPA packet", icon: "cpa" },
    ],
  },
  {
    items: [
      { href: "/history", label: "History", icon: "history" },
      { href: "/playbook", label: "Playbook", icon: "playbook" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ],
  },
];
