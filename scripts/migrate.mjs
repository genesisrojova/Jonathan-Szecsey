// Applies database migrations, then adds the starting data (once).
// Runs on every Vercel build (see "vercel-build" in package.json) and locally with `npm run db:migrate`.
import "dotenv/config";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
const db = drizzle(pool);
await migrate(db, { migrationsFolder: "./drizzle" });

const once = async (key, fn) => {
  const { rows } = await pool.query("select 1 from app_flags where key = $1", [key]);
  if (rows.length) return;
  await fn();
  await pool.query("insert into app_flags (key, value) values ($1, true)", [key]);
  console.log(`seeded: ${key}`);
};

await once("seed_business_info", async () => {
  await pool.query("insert into business_info (id) values (1) on conflict do nothing");
});

await once("seed_mileage_rates", async () => {
  // PLACEHOLDERS copied from the workbook. Update when the IRS publishes the 2027 rate.
  await pool.query(
    `insert into mileage_rates (starts_on, rate_per_mile, source) values
     ('2026-01-01', 0.725, 'IRS IR-2025-128 (irs.gov)'),
     ('2026-07-01', 0.76, 'IRS mid-year change (taxnews.ey.com/news/2026-1707). Check the 2027 rate')`,
  );
});

await once("seed_deadlines_2027", async () => {
  const rows = [
    ["2027-01-15", "Farmer option A: one estimated tax payment for 2026 (federal)", "CPA / Jonathan", "IRS farmers & fishers FAQ (irs.gov). Applies if 2/3+ of gross income is farming"],
    ["2027-01-31", "Send 1099-NEC to any worker paid $2,000+ in 2026, and file with the IRS", "Jonathan / CPA", "See the Labor page"],
    ["2027-01-31", "Apply or renew the GATE card for 2027", "Jonathan", "agr.georgia.gov/gate-faqs. No refunds on purchases made before you hold the card"],
    ["2027-01-31", "Year-end packet for 2026 to the CPA", "Jonathan", "CPA Packet page: Email packet to CPA"],
    ["2027-03-01", "Farmer option B: file the 2026 federal return and pay in full (no estimates needed)", "CPA", "IRS farmers & fishers FAQ. Georgia has a matching farmer rule: CPA to confirm"],
    ["2027-04-01", "Georgia LLC annual registration (Secretary of State)", "Jonathan", "georgia.gov/renew-llc. $25 late fee after April 1"],
    ["2027-04-01", "County business personal property return (equipment), if your county requires it", "Jonathan / CPA", "Check with the county tax assessor. Farm equipment may be exempt"],
    ["2027-04-15", "Regular deadline: 2026 federal (1040 + Schedule F) and Georgia (Form 500) returns", "CPA", "Only if not filed by March 1"],
    ["2027-12-31", "GATE card expires", "Jonathan", "Renew for 2028"],
    ["2028-01-15", "Farmer option A for 2027: one estimated payment", "CPA / Jonathan", "Same rule, next year"],
    ["2028-01-31", "Year-end packet for 2027 to the CPA", "Jonathan", "CPA Packet page: Email packet to CPA"],
    ["2028-03-01", "Farmer option B for 2027: file and pay in full", "CPA", "Same rule, next year"],
    [null, "Monthly or quarterly: Georgia sales tax return, if registered (usually the 20th after the period)", "Jonathan / CPA", "See the Sales Tax page"],
    [null, "By the 10th of every month: close the previous month", "Jonathan", "Match the records to bank and card statements, then use Send by email on the Dashboard"],
  ];
  for (const [due, what, who, notes] of rows) {
    await pool.query("insert into deadlines (due_date, what, who, notes) values ($1, $2, $3, $4)", [due, what, who, notes]);
  }
});

await once("seed_cpa_checklist_2027", async () => {
  const items = [
    "Bank statements, Jan-Dec",
    "Business card statements, Jan-Dec",
    "Receipts (exported from this app)",
    "Any 1099-K or 1099-NEC/MISC received (Square, PayPal, Venmo, customers)",
    "Equipment receipts for big purchases",
    "W-9s and 1099s for paid help",
    "GATE card copy",
    "ST-5 certificates from restaurants",
    "Sales tax returns filed (if registered)",
    "Farm loan statements (interest)",
    "Property tax bills for farm land or buildings",
    "Last year's tax return (new CPA only)",
    "Health insurance premiums paid (the CPA may deduct for self-employed)",
  ];
  let i = 0;
  for (const item of items) {
    await pool.query("insert into cpa_checklist (year, item, sort_order) values (2027, $1, $2)", [item, i++]);
  }
});

await pool.end();
console.log("database ready");
