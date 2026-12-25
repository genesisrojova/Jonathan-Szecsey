import {
  CUSTOMER_TYPES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAID_WITH,
  SALE_PAY_METHODS,
  TAXABLE_OPTIONS,
  YES_NO,
  DEADLINE_STATUS,
  APPLIES_OPTIONS,
  PAYMENT_TERMS,
  DELIVERY_DAYS,
  YES_NO_NA,
  SALE_KINDS,
  EXPENSE_KINDS,
  OTHER,
} from "./constants";

/** A list that also takes a name he types himself. */
const orOther = (label: string, placeholder?: string) => ({ option: OTHER, label, placeholder });

export type FieldType = "text" | "textarea" | "date" | "money" | "number" | "select" | "file" | "ref";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly string[];
  ref?: "customers" | "workers";
  hint?: string;
  placeholder?: string;
  defaultToday?: boolean;
  defaultValue?: string;
  /** Picking `option` opens a box to type the name. It is saved in `column`, or in the field itself when there is none. */
  other?: { option: string; column?: string; label: string; placeholder?: string };
  /** Folder name used for uploads. */
  folder?: string;
  /** Smallest step of a number, when it isn't 0.1. */
  step?: string;
  /** Not a column of its own: "kind" picks whether the amount is saved as a credit (negative), "stock" is saved as a stock count. */
  virtual?: boolean;
};

export type EntityDef = {
  key: EntityKey;
  title: string;
  singular: string;
  listPath: string;
  /** The date that decides which year's pages and totals an entry belongs to. */
  yearField?: string;
  intro?: string;
  fields: Field[];
};

export type EntityKey =
  | "sales"
  | "expenses"
  | "mileage"
  | "equipment"
  | "labor"
  | "workers"
  | "customers"
  | "prices"
  | "deadlines";

export const ENTITIES: Record<EntityKey, EntityDef> = {
  sales: {
    key: "sales",
    title: "Sales",
    singular: "sale",
    listPath: "/sales",
    yearField: "date",
    intro: "One entry per order or invoice. Add the items, and the date paid when the money comes in.",
    fields: [
      { name: "kind", label: "Type", type: "select", options: SALE_KINDS, defaultValue: SALE_KINDS[0], virtual: true, other: { option: OTHER, column: "kindName", label: "Your name for this sale", placeholder: "Farm stand, event, CSA box" }, hint: "Other lets you type your own name, and counts as a sale. Short on an item? Just lower it on the invoice. Poor-quality item already delivered? Add a credit here, and it comes off that customer's next invoice." },
      { name: "date", label: "Date delivered", type: "date", required: true, defaultToday: true },
      { name: "customerId", label: "Customer", type: "ref", ref: "customers", hint: "New customer? Pick “+ Add a new customer” in the list." },
      { name: "invoiceNo", label: "Invoice #", type: "text", placeholder: "1001", hint: "The next number is filled in for you." },
      { name: "dueDate", label: "Payment due", type: "date", hint: "Leave empty to use the customer's payment terms." },
      { name: "description", label: "What was sold", type: "textarea", placeholder: "6 lb mixed greens, 50 squash blossoms", hint: "Leave this empty if you added items above, and the app writes it for you. Type here only if you skipped the items." },
      { name: "category", label: "Income category", type: "select", options: INCOME_CATEGORIES.map((c) => c.name), defaultValue: "Restaurant sales", other: { option: "Other farm income", column: "categoryName", label: "What kind of income?", placeholder: "Farm tour, compost, honey" } },
      { name: "amount", label: "Amount ($)", type: "money", required: true, hint: "Adds up the items for you. Type it yourself only if you skip the items." },
      { name: "taxable", label: "Taxable sale?", type: "select", options: TAXABLE_OPTIONS, hint: "Restaurants that resell your produce give you an ST-5 certificate. CPA to confirm what is taxable." },
      { name: "salesTax", label: "Sales tax collected ($)", type: "money", hint: "Leave at 0 unless you are registered and charged tax." },
      { name: "payMethod", label: "Payment method", type: "select", options: SALE_PAY_METHODS, other: orOther("How did they pay?", "PayPal, trade, gift card") },
      { name: "datePaid", label: "Date paid", type: "date", hint: "Leave empty while the invoice is unpaid." },
      { name: "fileId", label: "Invoice photo or PDF (optional)", type: "file", folder: "invoices" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  expenses: {
    key: "expenses",
    title: "Expenses",
    singular: "expense",
    listPath: "/expenses",
    yearField: "date",
    intro: "One entry per farm purchase. Snap the receipt and attach it here. Big items over $2,500 go on Equipment. Paid help goes on Labor.",
    fields: [
      { name: "kind", label: "Type", type: "select", options: EXPENSE_KINDS, defaultValue: EXPENSE_KINDS[0], virtual: true, other: { option: OTHER, column: "kindName", label: "Your name for this expense", placeholder: "Deposit, membership, donation" }, hint: "Got money back from a seller? Pick Refund, and it lowers that category's total. Other counts as money out, like a purchase." },
      { name: "date", label: "Date", type: "date", required: true, defaultToday: true },
      { name: "vendor", label: "Vendor / seller", type: "text", placeholder: "Johnny's Seeds" },
      { name: "description", label: "What it was", type: "text", placeholder: "Spring seed order" },
      { name: "category", label: "Category", type: "select", options: EXPENSE_CATEGORIES.map((c) => c.name), required: true, other: { option: "Other farm expense", column: "categoryName", label: "What kind of expense?", placeholder: "Permit, class, lab test" } },
      { name: "amount", label: "Amount ($)", type: "money", required: true },
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH, other: orOther("What did you pay with?", "PayPal, store credit"), defaultValue: "Business card", hint: "Used a personal card by mistake? Still log it and pick Personal card." },
      { name: "fileId", label: "Receipt photo or PDF", type: "file", folder: "receipts" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  mileage: {
    key: "mileage",
    title: "Mileage",
    singular: "trip",
    listPath: "/mileage",
    yearField: "date",
    intro: "Every business trip: deliveries, supply runs, the bank. The IRS rate is applied by date.",
    fields: [
      { name: "date", label: "Date", type: "date", required: true, defaultToday: true },
      { name: "fromPlace", label: "From", type: "text", defaultValue: "Farm" },
      { name: "toPlace", label: "To", type: "text", placeholder: "Atlanta restaurants (4 stops) and back" },
      { name: "purpose", label: "Purpose", type: "text", placeholder: "Thursday deliveries" },
      { name: "miles", label: "Miles (round trip)", type: "number", required: true },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  equipment: {
    key: "equipment",
    title: "Equipment",
    singular: "equipment purchase",
    listPath: "/equipment",
    yearField: "dateBought",
    intro: "Anything that lasts more than a year and costs over $2,500 (greenhouse, tiller, cooler, truck). The CPA decides how to deduct it.",
    fields: [
      { name: "item", label: "Item", type: "text", required: true, placeholder: "Walk-behind tractor" },
      { name: "dateBought", label: "Date bought", type: "date", required: true, defaultToday: true },
      { name: "cost", label: "Cost ($)", type: "money", required: true },
      { name: "seller", label: "Seller", type: "text" },
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH, other: orOther("What did you pay with?", "PayPal, store credit") },
      { name: "newOrUsed", label: "New or used", type: "select", options: ["New", "Used"], other: orOther("What condition?", "Rebuilt, refurbished") },
      { name: "fileId", label: "Receipt photo or PDF", type: "file", folder: "equipment" },
      { name: "dateRetired", label: "Date sold or retired", type: "date" },
      { name: "soldFor", label: "Sold for ($)", type: "money" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  labor: {
    key: "labor",
    title: "Labor payments",
    singular: "payment",
    listPath: "/labor",
    yearField: "date",
    intro: "Log paid help only here, not on Expenses.",
    fields: [
      { name: "date", label: "Date", type: "date", required: true, defaultToday: true },
      { name: "workerId", label: "Worker", type: "ref", ref: "workers", required: true, hint: "Not listed? Add them under Workers first." },
      { name: "description", label: "Work done", type: "text", placeholder: "Helped plant tomatoes, 6 hrs" },
      { name: "amount", label: "Amount ($)", type: "money", required: true },
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH, other: orOther("What did you pay with?", "PayPal, store credit"), defaultValue: "Business check" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  workers: {
    key: "workers",
    title: "Workers",
    singular: "worker",
    listPath: "/labor",
    intro: "Get a W-9 from each person before the first payment.",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "contact", label: "Phone or email", type: "text" },
      { name: "w9OnFile", label: "W-9 on file?", type: "select", options: YES_NO, hint: "The IRS form with the worker's name and tax ID. You need it to send them a 1099 at year end." },
      { name: "fileId", label: "W-9 photo or PDF", type: "file", folder: "w9" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  customers: {
    key: "customers",
    title: "Customers",
    singular: "customer",
    listPath: "/customers",
    intro: "Each restaurant and customer: how they pay, their terms, and the new-buyer checklist (paperwork, ST-5, delivery).",
    fields: [
      { name: "name", label: "Customer name", type: "text", required: true, placeholder: "Chef Marco's Bistro" },
      { name: "type", label: "Type", type: "select", options: CUSTOMER_TYPES, other: orOther("What type of customer?", "School, caterer"), defaultValue: "Restaurant" },
      { name: "contact", label: "Contact person", type: "text" },
      { name: "phoneEmail", label: "Phone or email", type: "text" },
      { name: "billingEmail", label: "Customer email", type: "text", placeholder: "accounts@restaurant.com", hint: "Invoices and payment reminders go to this address." },
      { name: "payMethod", label: "How they pay", type: "select", options: SALE_PAY_METHODS, other: orOther("How do they pay?", "PayPal, trade") },
      { name: "terms", label: "Payment terms", type: "select", options: PAYMENT_TERMS, other: orOther("What terms did you agree on?", "10 days, or first of the month"), hint: "Sets the due date on each invoice. Paid on delivery = cash or check at the door. Net 30 = due 30 days after the invoice (check or bank transfer)." },
      { name: "deliveryDay", label: "Delivery day", type: "select", options: DELIVERY_DAYS, other: orOther("Which day or days?", "Tuesday and Friday"), defaultValue: "Thursday" },
      { name: "dropOff", label: "Drop-off instructions", type: "text", placeholder: "Back door, ask for the sous chef" },
      { name: "vendorFormDone", label: "Their vendor or new-supplier form done?", type: "select", options: YES_NO_NA, hint: "The sign-up form a restaurant gives you so its office can pay you. It asks for your business name, address and bank or check details. Pick Yes once you filled it in and sent it back, or Not needed if they have no form." },
      { name: "w9Sent", label: "Your W-9 sent to them?", type: "select", options: YES_NO_NA, hint: "The one-page IRS form with your business name and tax ID (EIN). Restaurants keep it so they can report what they paid you. You fill it in once and send the same copy to each one that asks." },
      { name: "insuranceCert", label: "Insurance certificate sent?", type: "select", options: YES_NO_NA, hint: "A page from your insurance company showing you have liability cover. Only needed if they ask." },
      { name: "buysToResell", label: "Buys to resell? (restaurant)", type: "select", options: YES_NO, hint: "Yes if they sell your produce on to their own customers, like a restaurant putting it on the menu. No if they eat it themselves." },
      { name: "st5OnFile", label: "ST-5 certificate on file?", type: "select", options: YES_NO, hint: "Georgia's resale certificate. A customer who buys to resell fills it in and gives it to you. It is your proof for not charging them sales tax. Pick Yes once you have their signed copy." },
      { name: "st5Date", label: "ST-5 date received", type: "date", hint: "The day they gave you the signed form." },
      { name: "st5FileId", label: "ST-5 photo or PDF", type: "file", folder: "st5" },
      { name: "notes", label: "Notes", type: "textarea", placeholder: "Prefers texts, orders by Monday 5 PM" },
    ],
  },
  prices: {
    key: "prices",
    title: "Prices & inventory",
    singular: "item",
    listPath: "/prices",
    intro: "What you sell, what you charge, and how many you have left. Picking an item on a sale takes it off here.",
    fields: [
      { name: "item", label: "Item", type: "text", required: true, placeholder: "Squash blossoms" },
      { name: "unit", label: "Unit", type: "text", placeholder: "lb, bunch, each, case" },
      { name: "price", label: "Price per unit ($)", type: "money" },
      { name: "stock", label: "How many you have now", type: "number", virtual: true, step: "0.01", placeholder: "20", hint: "In the unit above. Sales take it down from here. Leave empty if you don't want to count this item." },
      { name: "lowAt", label: "Tell me when this many are left", type: "number", step: "0.01", placeholder: "5", hint: "It shows under your bell. Leave empty to be told only when none are left." },
      { name: "season", label: "Season", type: "text", placeholder: "Jun-Sep" },
      { name: "niche", label: "Niche item? (name your own price)", type: "select", options: YES_NO },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  deadlines: {
    key: "deadlines",
    title: "Deadlines",
    singular: "deadline",
    listPath: "/deadlines",
    fields: [
      { name: "dueDate", label: "Due date", type: "date", hint: "Leave empty for a recurring reminder." },
      { name: "what", label: "What", type: "text", required: true },
      { name: "who", label: "Who files", type: "text" },
      { name: "applies", label: "Applies to Jonathan?", type: "select", options: APPLIES_OPTIONS },
      { name: "status", label: "Status", type: "select", options: DEADLINE_STATUS, defaultValue: "Not started" },
      { name: "doneOn", label: "Done on", type: "date" },
      { name: "notes", label: "Source / notes", type: "textarea" },
    ],
  },
};

export function isEntityKey(k: string): k is EntityKey {
  return k in ENTITIES;
}
