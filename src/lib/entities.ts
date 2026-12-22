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
} from "./constants";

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
  /** Folder name used for uploads. */
  folder?: string;
  /** Not a database column: "kind" picks whether the amount is saved as a credit (negative). */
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
      { name: "kind", label: "Type", type: "select", options: SALE_KINDS, defaultValue: SALE_KINDS[0], virtual: true, hint: "Short on an item? Just lower it on the invoice. Poor-quality item already delivered? Add a credit here, and it comes off that customer's next invoice." },
      { name: "date", label: "Date delivered", type: "date", required: true, defaultToday: true },
      { name: "customerId", label: "Customer", type: "ref", ref: "customers", hint: "Not listed? Add them on the Customers page first." },
      { name: "invoiceNo", label: "Invoice #", type: "text", placeholder: "1001", hint: "The next number is filled in for you." },
      { name: "dueDate", label: "Payment due", type: "date", hint: "Leave empty to use the customer's payment terms." },
      { name: "description", label: "What was sold", type: "textarea", placeholder: "6 lb mixed greens, 50 squash blossoms", hint: "Filled in from the items if you leave it empty." },
      { name: "category", label: "Income category", type: "select", options: INCOME_CATEGORIES.map((c) => c.name), defaultValue: "Restaurant sales" },
      { name: "amount", label: "Amount ($)", type: "money", required: true, hint: "Adds up the items for you. Type it yourself only if you skip the items." },
      { name: "taxable", label: "Taxable sale?", type: "select", options: TAXABLE_OPTIONS, hint: "Restaurants that resell your produce give you an ST-5 certificate. CPA to confirm what is taxable." },
      { name: "salesTax", label: "Sales tax collected ($)", type: "money", hint: "Leave at 0 unless you are registered and charged tax." },
      { name: "payMethod", label: "Payment method", type: "select", options: SALE_PAY_METHODS },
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
      { name: "kind", label: "Type", type: "select", options: EXPENSE_KINDS, defaultValue: EXPENSE_KINDS[0], virtual: true, hint: "Got money back from a seller? Pick Refund. It lowers that category's total." },
      { name: "date", label: "Date", type: "date", required: true, defaultToday: true },
      { name: "vendor", label: "Vendor / seller", type: "text", placeholder: "Johnny's Seeds" },
      { name: "description", label: "What it was", type: "text", placeholder: "Spring seed order" },
      { name: "category", label: "Category", type: "select", options: EXPENSE_CATEGORIES.map((c) => c.name), required: true },
      { name: "amount", label: "Amount ($)", type: "money", required: true },
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH, defaultValue: "Business card", hint: "Used a personal card by mistake? Still log it and pick Personal card." },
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
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH },
      { name: "newOrUsed", label: "New or used", type: "select", options: ["New", "Used"] },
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
      { name: "paidWith", label: "Paid with", type: "select", options: PAID_WITH, defaultValue: "Business check" },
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
      { name: "w9OnFile", label: "W-9 on file?", type: "select", options: YES_NO },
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
      { name: "type", label: "Type", type: "select", options: CUSTOMER_TYPES, defaultValue: "Restaurant" },
      { name: "contact", label: "Contact person", type: "text" },
      { name: "phoneEmail", label: "Phone or email", type: "text" },
      { name: "billingEmail", label: "Email for invoices", type: "text", placeholder: "accounts@restaurant.com", hint: "Where invoices and reminders go, if not the email above." },
      { name: "payMethod", label: "How they pay", type: "select", options: SALE_PAY_METHODS },
      { name: "terms", label: "Payment terms", type: "select", options: PAYMENT_TERMS, hint: "Sets the due date on each invoice. Paid on delivery = cash or check at the door. Net 30 = due 30 days after the invoice (check or bank transfer)." },
      { name: "deliveryDay", label: "Delivery day", type: "select", options: DELIVERY_DAYS, defaultValue: "Thursday" },
      { name: "dropOff", label: "Drop-off instructions", type: "text", placeholder: "Back door, ask for the sous chef" },
      { name: "vendorFormDone", label: "Their vendor or new-supplier form done?", type: "select", options: YES_NO_NA, hint: "Some restaurants have their own form to set you up as a supplier." },
      { name: "w9Sent", label: "Your W-9 sent to them?", type: "select", options: YES_NO_NA, hint: "Restaurants often ask suppliers for a W-9 before they can pay." },
      { name: "insuranceCert", label: "Insurance certificate sent?", type: "select", options: YES_NO_NA, hint: "Only if they ask for proof of liability insurance." },
      { name: "buysToResell", label: "Buys to resell? (restaurant)", type: "select", options: YES_NO },
      { name: "st5OnFile", label: "ST-5 certificate on file?", type: "select", options: YES_NO },
      { name: "st5Date", label: "ST-5 date received", type: "date" },
      { name: "st5FileId", label: "ST-5 photo or PDF", type: "file", folder: "st5" },
      { name: "notes", label: "Notes", type: "textarea", placeholder: "Prefers texts, orders by Monday 5 PM" },
    ],
  },
  prices: {
    key: "prices",
    title: "Price list",
    singular: "item",
    listPath: "/prices",
    intro: "Your items and prices, so sales stay consistent. Update each season.",
    fields: [
      { name: "item", label: "Item", type: "text", required: true, placeholder: "Squash blossoms" },
      { name: "unit", label: "Unit", type: "text", placeholder: "lb, bunch, each, case" },
      { name: "price", label: "Price per unit ($)", type: "money" },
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
