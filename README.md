# Abundant Harvest Books

A small bookkeeping and tax web app for Abundant Harvest LLC (farm-to-chef produce, Georgia).
It replaces the Excel workbook with something Jonathan can open in any browser, on a computer or a phone.

**Not tax advice.** Every rate and rule in the app is a placeholder for the CPA to confirm.

## What's in it

| Page | What it does |
| --- | --- |
| Dashboard | Money in, money out and profit by month, a rough tax set-aside, a "needs attention" list, and deadlines due in 30 days |
| Sales | Every order or invoice, with item lines from Prices & inventory, auto invoice numbers, due dates from the customer's terms, overdue flags, a PDF invoice to email, credits/refunds, and "Mark paid today" |
| Expenses | Every farm purchase in IRS Schedule F categories, with a receipt photo or PDF |
| Mileage | Business trips; the IRS rate is applied by date |
| Equipment | Purchases over $2,500 (kept out of profit; the CPA decides the deduction) |
| Labor | Workers (W-9 upload) and payments, with a 1099-NEC flag at the threshold ($2,000) |
| Customers | Payment terms, invoice email, delivery day, a new-buyer checklist (vendor form, W-9 sent, insurance certificate, ST-5) |
| Prices & inventory | Items, units, prices, seasons and how many are left. Sales take their items off the stock, and the bell says when an item is at or under its own low number |
| Sales tax | Taxable vs resale sales by month and quarter, due dates, and filed/paid tracking |
| Deadlines | 2027 tax and filing dates with status |
| CPA packet | Schedule F summary, document checklist, **Excel packet download** and **receipts .zip download** |
| Settings | Business info (EIN, bank last 4, CPA, GATE card), tax rates, IRS mileage rates, who can sign in |

Only signed-in people can see anything, including receipt files. The sign-in page has a "New here?" form, but a new login always needs a one-time invite code (7 days) made in Settings by someone already signed in, so a stranger who finds the page can't get in.

The first time someone signs in they get a short setup (`/welcome`): password, two-step sign-in, business details, taxes and CPA, mileage rate, customers and prices. Each step can be skipped, and Settings opens it again.

**Inventory** (`src/lib/stock.ts`). What is left is never stored. It is the last count, plus harvests added since, minus the item lines on sales delivered since, so changing or deleting a sale corrects it. Credits put nothing back, and a line in another unit than the item's is not taken off (the sale form and the list both say so).

**"Other" choices.** A list field with `other` in `src/lib/entities.ts` opens a box to type a name. For payment methods and similar lists the name is saved in the field itself. For the type and the category it goes in `kind_name` / `category_name`, so totals and Schedule F lines keep using the fixed category.

**Theme.** Light or dark, picked in Settings and kept in a cookie on each device. Dark values are at the top of `src/app/globals.css`.

Sign-in has **Forgot password**: an emailed reset link (when email is set up) or a one-time recovery code made in Settings. Changing or resetting a password signs out every other device.

**Two-step sign-in** (`src/lib/two-step.ts`) is off until each person turns it on, in the first-time setup or in Settings. After that a new phone or computer needs a 6-digit code from an authenticator app as well as the password, and so do the reset link and the recovery code. Remembered devices aren't asked for a year; five wrong codes pause codes for 15 minutes. Without the phone: use one of the 8 backup codes, or connect a new phone from a device that is still signed in. If all of that is lost, check it really is them and run `npm run user:two-step-off -- email`. Changing `AUTH_SECRET` makes the saved authenticator keys unreadable, so everyone then needs a backup code or that command.

### Email (optional)

Set `RESEND_API_KEY` and `EMAIL_FROM` (an address on a domain verified at resend.com) to turn on:
- reset-password emails, and
- the **automatic monthly summary** (Settings → "Send the monthly summary automatically"), sent on the 2nd of each month by the Vercel cron in `vercel.json` to the monthly-summary email and the business email, with the Excel summary and receipts zip attached. Set `CRON_SECRET` so only Vercel can start it.

**No website domain yet?** Create the Resend account with the business Gmail itself (abundantharvestfresh@gmail.com) and set `EMAIL_FROM` to `Abundant Harvest <onboarding@resend.dev>`. Resend's shared test sender only delivers to the email that owns the Resend account, which here is exactly who should get the monthly summary and reset emails. It can't send to anyone else (for example the CPA), so move to a verified domain if that's ever needed.

Without them everything else works: emails are drafted on the phone, and "Forgot password" uses the recovery code.

## Stack

- Next.js 16 (App Router, server actions), Tailwind CSS 4
- Postgres on Neon, through Drizzle ORM (`src/db/schema.ts`, migrations in `drizzle/`)
- Receipts in a **private** Vercel Blob store. Without `BLOB_READ_WRITE_TOKEN` they are kept in the database instead (fine for local use).
- Sign-in: email + password (bcrypt), signed session cookie (`jose`)

## Run it locally

```bash
cp .env.example .env        # fill in DATABASE_URL, AUTH_SECRET, SETUP_CODE
npm install
npm run db:migrate          # creates tables and the starting deadlines, checklist and mileage rates
npm run dev
```

Open http://localhost:3000. With no logins yet the sign-in page asks for `SETUP_CODE` and creates the first login.
You can also create a login from the command line: `npm run user:create -- email "Name" "password"`.

## Deploy (Vercel + Neon)

1. Create a Neon project and copy the **pooled** connection string.
2. Import this repo into Vercel.
3. In the Vercel project, add a **private** Blob store (Storage → Blob → access: private). This adds `BLOB_READ_WRITE_TOKEN`.
4. Add environment variables: `DATABASE_URL`, `AUTH_SECRET` (`openssl rand -base64 32`), `SETUP_CODE`.
5. Deploy. The `vercel-build` script runs the migrations before building.
6. Open the app once to create Jonathan's login, then invite anyone else who needs access under Settings → People who can sign in. Remove `SETUP_CODE` afterwards.

## Placeholders to confirm with the CPA

- IRS mileage rate for 2027 (only the 2026 rates are seeded)
- Federal income tax rate (12% is a guess), Georgia 4.865% assumed for 2027, SE tax 15.3% × 92.35%
- 1099-NEC threshold $2,000 (indexed for inflation from 2027)
- Which sales are taxable, and the Georgia sales tax due dates (20th of the month after the period)
