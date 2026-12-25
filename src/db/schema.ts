import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  date,
  boolean,
  timestamp,
  jsonb,
  index,
  customType,
  doublePrecision,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const money = (name: string) => numeric(name, { precision: 12, scale: 2, mode: "number" });

const stamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

/** People who can sign in (Jonathan, plus anyone he adds in Settings). */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Jonathan's own login. Changes made by any other login show up in his notifications. */
  isOwner: boolean("is_owner").default(false).notNull(),
  /** bcrypt hash of a one-time recovery code, used on "Forgot password" when email isn't set up. */
  recoveryCodeHash: text("recovery_code_hash"),
  /** Sessions signed before this time are no longer accepted (set when the password changes). */
  sessionsValidAfter: timestamp("sessions_valid_after", { withTimezone: true }),
  /** When this person finished (or skipped) the first-time setup. Empty = show it after sign-in. */
  welcomedAt: timestamp("welcomed_at", { withTimezone: true }),
  /** Two-step sign-in (lib/two-step.ts). The authenticator app's key, encrypted. Set = a new device needs a code. */
  totpSecret: text("totp_secret"),
  /** A key shown during setup but not confirmed with a code yet. It protects nothing until it moves to totp_secret. */
  totpPending: text("totp_pending"),
  totpPendingAt: timestamp("totp_pending_at", { withTimezone: true }),
  /** The 30-second step of the last accepted code, so a code can't be used twice. */
  totpLastStep: integer("totp_last_step"),
  /** Wrong codes in a row, and when guessing opens again. */
  codeFails: integer("code_fails").default(0).notNull(),
  codeLockedUntil: timestamp("code_locked_until", { withTimezone: true }),
  ...stamps,
});

/** Phones and computers that already gave a code, so they aren't asked again. Only a hash of the cookie is stored. */
export const trustedDevices = pgTable("trusted_devices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  /** "iPhone, Safari" */
  label: text("label").notNull(),
  lastSignIn: timestamp("last_sign_in", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...stamps,
});

/** One-time codes for signing in without the phone. Only hashes are stored. */
export const backupCodes = pgTable("backup_codes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  codeHash: text("code_hash").notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  ...stamps,
});

/** "Forgot password" links. Only a hash of the token is stored. */
export const passwordResets = pgTable("password_resets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  ...stamps,
});

/** One-time invite codes for making a new login. Only a hash of the code is stored. */
export const invites = pgTable("invites", {
  id: serial("id").primaryKey(),
  codeHash: text("code_hash").notNull().unique(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "cascade" }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  ...stamps,
});

/** One row: the business details and the rates the app uses. */
export const businessInfo = pgTable("business_info", {
  id: integer("id").primaryKey().default(1),
  /** Not used: the name is fixed as BUSINESS_NAME in lib/constants. */
  legalName: text("legal_name").default("Abundant Harvest LLC"),
  formedOn: date("formed_on"),
  ein: text("ein"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  salesTaxNumber: text("sales_tax_number"),
  salesTaxFrequency: text("sales_tax_frequency").default("Not registered"),
  gateCardNumber: text("gate_card_number"),
  gateCardExpires: date("gate_card_expires"),
  bankName: text("bank_name"),
  checkingLast4: text("checking_last4"),
  cardLast4: text("card_last4"),
  paymentApps: text("payment_apps"),
  cpaName: text("cpa_name"),
  cpaFirm: text("cpa_firm"),
  cpaPhone: text("cpa_phone"),
  cpaEmail: text("cpa_email"),
  cpaContactOk: text("cpa_contact_ok"),
  pastPenalties: text("past_penalties"),
  bookkeeperEmail: text("bookkeeper_email"),
  monthlyEmailAuto: boolean("monthly_email_auto").default(false).notNull(),
  /** "YYYY-MM" of the last month the automatic summary was sent for. */
  monthlyEmailLastSent: text("monthly_email_last_sent"),
  taxYear: integer("tax_year").default(2027).notNull(),
  threshold1099: money("threshold_1099").default(2000).notNull(),
  seTaxRate: numeric("se_tax_rate", { precision: 6, scale: 5, mode: "number" }).default(0.153).notNull(),
  federalRate: numeric("federal_rate", { precision: 6, scale: 5, mode: "number" }).default(0.12).notNull(),
  stateRate: numeric("state_rate", { precision: 6, scale: 5, mode: "number" }).default(0.04865).notNull(),
  ...stamps,
});

export const mileageRates = pgTable("mileage_rates", {
  id: serial("id").primaryKey(),
  startsOn: date("starts_on").notNull(),
  ratePerMile: numeric("rate_per_mile", { precision: 6, scale: 4, mode: "number" }).notNull(),
  source: text("source"),
  ...stamps,
});

/** Uploaded receipt photos, PDFs and W-9s. Stored in Vercel Blob (private) or, without Blob, in the database. */
export const files = pgTable("files", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  blobPathname: text("blob_pathname"),
  data: bytea("data"),
  ...stamps,
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type"),
  contact: text("contact"),
  phoneEmail: text("phone_email"),
  payMethod: text("pay_method"),
  terms: text("terms"),
  buysToResell: text("buys_to_resell"),
  st5OnFile: text("st5_on_file"),
  st5Date: date("st5_date"),
  st5FileId: integer("st5_file_id").references(() => files.id, { onDelete: "set null" }),
  // New-buyer checklist
  billingEmail: text("billing_email"),
  deliveryDay: text("delivery_day"),
  dropOff: text("drop_off"),
  vendorFormDone: text("vendor_form_done"),
  w9Sent: text("w9_sent"),
  insuranceCert: text("insurance_cert"),
  notes: text("notes"),
  ...stamps,
});

export const prices = pgTable("prices", {
  id: serial("id").primaryKey(),
  item: text("item").notNull(),
  unit: text("unit"),
  price: money("price"),
  /** Jonathan is told when this many or fewer are left. Empty = when none are left. */
  lowAt: numeric("low_at", { precision: 10, scale: 2, mode: "number" }),
  season: text("season"),
  niche: text("niche"),
  notes: text("notes"),
  ...stamps,
});

/**
 * What Jonathan types about his stock: a count of what he has, or a harvest added on top.
 * What is left is worked out from these and the sales (lib/stock.ts), never stored.
 */
export const stockEntries = pgTable(
  "stock_entries",
  {
    id: serial("id").primaryKey(),
    priceId: integer("price_id").references(() => prices.id, { onDelete: "cascade" }).notNull(),
    kind: text("kind").$type<"count" | "added">().notNull(),
    /** Empty on a count = he stopped counting this item. */
    qty: numeric("qty", { precision: 10, scale: 2, mode: "number" }),
    /** The item's unit at the time. */
    unit: text("unit"),
    onDate: date("on_date").notNull(),
    ...stamps,
  },
  (t) => [index("stock_entries_price").on(t.priceId, t.id)],
);

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  invoiceNo: text("invoice_no"),
  /** When payment is due. Filled from the customer's payment terms if left empty. */
  dueDate: date("due_date"),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
  /** His own name for this kind of entry, when the type is "Other". */
  kindName: text("kind_name"),
  description: text("description"),
  category: text("category"),
  /** What it was exactly, when the category is the "Other farm ..." one. Totals still use the category. */
  categoryName: text("category_name"),
  taxable: text("taxable"),
  amount: money("amount").notNull(),
  salesTax: money("sales_tax").default(0),
  payMethod: text("pay_method"),
  datePaid: date("date_paid"),
  /** On a credit: the later invoice it was taken off (Jonathan credits a chef on their next order). Empty = still open. */
  creditOnSaleId: integer("credit_on_sale_id"),
  fileId: integer("file_id").references(() => files.id, { onDelete: "set null" }),
  notes: text("notes"),
  ...stamps,
});

/** Item lines on a sale (or a credit). The sale's amount is the sum of its lines. */
export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").references(() => sales.id, { onDelete: "cascade" }).notNull(),
  priceId: integer("price_id").references(() => prices.id, { onDelete: "set null" }),
  item: text("item").notNull(),
  unit: text("unit"),
  qty: numeric("qty", { precision: 10, scale: 2, mode: "number" }).notNull(),
  unitPrice: money("unit_price").notNull(),
  lineTotal: money("line_total").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  ...stamps,
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  vendor: text("vendor"),
  /** His own name for this kind of entry, when the type is "Other". */
  kindName: text("kind_name"),
  description: text("description"),
  category: text("category"),
  /** What it was exactly, when the category is the "Other farm ..." one. Totals still use the category. */
  categoryName: text("category_name"),
  amount: money("amount").notNull(),
  paidWith: text("paid_with"),
  fileId: integer("file_id").references(() => files.id, { onDelete: "set null" }),
  notes: text("notes"),
  ...stamps,
});

export const mileage = pgTable("mileage", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  fromPlace: text("from_place"),
  toPlace: text("to_place"),
  purpose: text("purpose"),
  miles: numeric("miles", { precision: 8, scale: 1, mode: "number" }).notNull(),
  notes: text("notes"),
  ...stamps,
});

export const equipment = pgTable("equipment", {
  id: serial("id").primaryKey(),
  item: text("item").notNull(),
  dateBought: date("date_bought").notNull(),
  cost: money("cost").notNull(),
  seller: text("seller"),
  paidWith: text("paid_with"),
  newOrUsed: text("new_or_used"),
  fileId: integer("file_id").references(() => files.id, { onDelete: "set null" }),
  dateRetired: date("date_retired"),
  soldFor: money("sold_for"),
  notes: text("notes"),
  ...stamps,
});

export const workers = pgTable("workers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact"),
  w9OnFile: text("w9_on_file"),
  fileId: integer("file_id").references(() => files.id, { onDelete: "set null" }),
  notes: text("notes"),
  ...stamps,
});

export const laborPayments = pgTable("labor_payments", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  workerId: integer("worker_id").references(() => workers.id, { onDelete: "set null" }),
  description: text("description"),
  amount: money("amount").notNull(),
  paidWith: text("paid_with"),
  notes: text("notes"),
  ...stamps,
});

export const salesTaxFilings = pgTable(
  "sales_tax_filings",
  {
    id: serial("id").primaryKey(),
    year: integer("year").notNull(),
    period: text("period").notNull(), // "01".."12" or "Q1".."Q4" or "Y"
    filedOn: date("filed_on"),
    paid: money("paid"),
    confirmation: text("confirmation"),
    ...stamps,
  },
  (t) => [uniqueIndex("sales_tax_filings_year_period").on(t.year, t.period)],
);

export const deadlines = pgTable("deadlines", {
  id: serial("id").primaryKey(),
  dueDate: date("due_date"),
  what: text("what").notNull(),
  who: text("who"),
  applies: text("applies"),
  status: text("status").default("Not started"),
  doneOn: date("done_on"),
  notes: text("notes"),
  ...stamps,
});

export const cpaChecklist = pgTable("cpa_checklist", {
  id: serial("id").primaryKey(),
  year: integer("year").notNull(),
  item: text("item").notNull(),
  status: text("status").default("Not yet"),
  sortOrder: integer("sort_order").default(0),
  ...stamps,
});

/** One value on an entry: what it was and what it became. */
export type HistoryDetail = { label: string; from: string | null; to: string | null };

/** Every change made in the app (lib/history.ts). Rows are only ever added, and the app has no way to edit or remove them. */
export const history = pgTable(
  "history",
  {
    id: serial("id").primaryKey(),
    at: timestamp("at", { withTimezone: true }).defaultNow().notNull(),
    /** The name is kept too, so it still shows after that login is removed. */
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    userName: text("user_name").notNull(),
    action: text("action").$type<"added" | "changed" | "removed" | "sent">().notNull(),
    /** The page it belongs to: a key of SECTIONS in lib/history.ts. */
    section: text("section").notNull(),
    /** "sale", "worker", "login" */
    kind: text("kind").notNull(),
    /** The entry to open, when it is one with an edit page. */
    entity: text("entity"),
    recordId: integer("record_id"),
    title: text("title").notNull(),
    details: jsonb("details").$type<HistoryDetail[]>().default([]).notNull(),
    /** Made by someone other than Jonathan, so he is told about it until seen_at is set. */
    notify: boolean("notify").default(false).notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }),
  },
  (t) => [index("history_section_at").on(t.section, t.at)],
);

/** Notes pinned to the playbook web page (/guide): what someone wants added or changed. */
export const guideComments = pgTable(
  "guide_comments",
  {
    id: serial("id").primaryKey(),
    /** The part of the page it is pinned to, see describeSpot in lib/guide.ts. Empty = the whole page. */
    spot: text("spot"),
    /** How far across and down that part, 0 to 1. */
    x: doublePrecision("x"),
    y: doublePrecision("y"),
    body: text("body").notNull(),
    /** The name is kept too, so it still shows after that login is removed. */
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    userName: text("user_name").notNull(),
    doneAt: timestamp("done_at", { withTimezone: true }),
    ...stamps,
  },
  (t) => [index("guide_comments_created_at").on(t.createdAt)],
);

/** Jonathan's links to the playbook web page. A link works until it expires or is ended, and only the newest one can be working. */
export const guideLinks = pgTable("guide_links", {
  id: serial("id").primaryKey(),
  /** The random part of the link. It opens nothing without Jonathan's own sign-in, so it is kept readable to copy again. */
  token: text("token").notNull().unique(),
  /** Set the first time Jonathan opens the link, which is when his days start. Empty = he hasn't yet. */
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  ...stamps,
});

export const flags = pgTable("app_flags", {
  key: text("key").primaryKey(),
  value: boolean("value").default(true),
});
