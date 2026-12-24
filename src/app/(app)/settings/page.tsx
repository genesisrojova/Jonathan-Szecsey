import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { addUser, changePassword, removeUser, saveSettings, sendLastMonthNow } from "@/app/actions";
import { eq } from "drizzle-orm";
import { RecoveryCode } from "@/components/RecoveryCode";
import { emailConfigured } from "@/lib/mailer";
import { lastMonth, summaryRecipients } from "@/lib/monthly";
import { ActionForm } from "@/components/ActionForm";
import { InviteCode } from "@/components/InviteCode";
import { MileageRates } from "@/components/MileageRates";
import { RateFields, SettingField } from "@/components/SettingField";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { TwoStep } from "@/components/TwoStep";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getMileageRates, getSettings } from "@/lib/reports";
import { SALES_TAX_FREQUENCY } from "@/lib/constants";
import { SearchBox } from "@/components/SearchBox";

export const metadata = { title: "Settings" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-4 border-t border-soil-200 pt-6 lg:grid-cols-[200px_1fr] lg:gap-10">
      <h2>{title}</h2>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ recovered?: string; backup?: string }> }) {
  const me = await requireUser();
  const { recovered, backup } = await searchParams;
  const mail = emailConfigured();
  const [myRow] = await db.select({ code: schema.users.recoveryCodeHash }).from(schema.users).where(eq(schema.users.id, me.id));
  const [s, rates, users] = await Promise.all([
    getSettings(),
    getMileageRates(),
    db.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email, owner: schema.users.isOwner }).from(schema.users).orderBy(asc(schema.users.id)),
  ]);
  return (
    <div className="space-y-8">
      <PageHeader title="Business info & settings" intro="Fill this in once and update it if anything changes. The rates below are placeholders for the CPA to confirm." actions={<Link href="/welcome" className="btn-secondary">Open first-time setup</Link>} />
      <SearchBox scope="settings" barClass="mb-6" />
      {recovered ? (
        <p className="notice" role="status">
          Your new password is saved. Your recovery code was used up, so make a new one under My recovery code below.
        </p>
      ) : null}

      {backup ? (
        <p className="notice" role="status">
          You signed in with a backup code. If your phone is lost or new, connect the new one under <a href="#two-step" className="link">Two-step sign-in</a> below.
        </p>
      ) : null}

      <section id="theme" className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2>Theme</h2>
          <p className="mt-1 text-sm text-stone-600">How the app looks on this phone or computer.</p>
        </div>
        <ThemeSwitch />
      </section>

      <div>
        <ActionForm action={saveSettings} submit="Save business info" className="space-y-8">
          <Section title="The business">
            <SettingField name="formedOn" label="Date the LLC was formed" value={s.formedOn} type="date" />
            <SettingField name="ein" label="EIN (federal tax ID)" value={s.ein} hint="From the IRS EIN letter (CP 575)" />
            <SettingField name="address" label="Business address" value={s.address} />
            <SettingField name="phone" label="Phone" value={s.phone} />
            <SettingField name="email" label="Business email" value={s.email} />
            <SettingField name="salesTaxNumber" label="Georgia sales tax number" value={s.salesTaxNumber} hint="Only if the CPA says to register (Georgia Tax Center)" />
            <SettingField name="salesTaxFrequency" label="Sales tax filing frequency" value={s.salesTaxFrequency} options={SALES_TAX_FREQUENCY} />
            <SettingField name="gateCardNumber" label="GATE card number" value={s.gateCardNumber} hint="Georgia Agriculture Tax Exemption" />
            <SettingField name="gateCardExpires" label="GATE card expires" value={s.gateCardExpires} type="date" />
          </Section>
          <Section title="Banking">
            <SettingField name="bankName" label="Business bank" value={s.bankName} />
            <SettingField name="checkingLast4" label="Checking account (last 4 digits)" value={s.checkingLast4} hint="Last 4 digits only, never the full number" />
            <SettingField name="cardLast4" label="Business card (last 4 digits)" value={s.cardLast4} />
            <SettingField name="paymentApps" label="Apps used to get paid" value={s.paymentApps} hint="For example Zelle, Venmo, Square" />
          </Section>
          <Section title="CPA">
            <SettingField name="cpaName" label="CPA name" value={s.cpaName} />
            <SettingField name="cpaFirm" label="CPA firm" value={s.cpaFirm} />
            <SettingField name="cpaPhone" label="CPA phone" value={s.cpaPhone} />
            <SettingField name="cpaEmail" label="CPA email" value={s.cpaEmail} />
            <SettingField name="pastPenalties" label="Penalties paid last time (if known)" value={s.pastPenalties} hint="The baseline the new system should beat" />
            <SettingField name="bookkeeperEmail" label="Email for monthly summaries (optional)" value={s.bookkeeperEmail} type="email" hint="A bookkeeper, the CPA, or your own email. The dashboard's Email button fills it in." />
            <div className="sm:col-span-2">
              <label className="flex items-start gap-3 text-sm">
                <input type="hidden" name="__monthlyEmail" value="1" />
                <input type="checkbox" name="monthlyEmailAuto" defaultChecked={s.monthlyEmailAuto} className="mt-0.5 shrink-0" disabled={!mail} />
                <span>
                  <strong>Send the monthly summary automatically</strong> on the 2nd of each month, with the Excel summary and receipts attached.
                  It goes to the email above and to the business email, so you keep a copy.
                </span>
              </label>
              <p className="hint">
                {mail
                  ? s.monthlyEmailLastSent
                    ? `Last sent for ${s.monthlyEmailLastSent}.`
                    : "Not sent yet."
                  : "Automatic email isn't set up on the server yet, so this is off. The dashboard's Email button still works."}
              </p>
              {/* Keep the saved setting when the box is disabled (disabled boxes aren't sent). */}
              {!mail && s.monthlyEmailAuto ? <input type="hidden" name="monthlyEmailAuto" value="on" /> : null}
            </div>
          </Section>
          <Section title="Rates the app uses">
            <SettingField name="taxYear" label="Tax year" value={s.taxYear} type="number" />
            <SettingField name="threshold1099" label="1099 threshold per worker ($)" value={s.threshold1099} type="number" hint="$2,000 for payments from 2026 on, indexed for inflation from 2027. CPA to confirm." />
            <RateFields s={s} />
          </Section>
        </ActionForm>
      </div>

      {mail ? (
        <section className="card space-y-3">
          <h2>Send a monthly summary now</h2>
          <p className="text-sm text-stone-600">
            Emails the {(() => { const l = lastMonth(); return `${l.year}-${String(l.month).padStart(2, "0")}`; })()} summary and receipts right away
            {summaryRecipients(s).length ? ` to ${summaryRecipients(s).join(", ")}` : ". Add an email above first"}.
          </p>
          <ActionForm action={sendLastMonthNow} submit="Send last month now" className="space-y-3"><span /></ActionForm>
        </section>
      ) : null}

      <section className="card space-y-4">
        <h2>IRS mileage rates</h2>
        <MileageRates rates={rates} />
      </section>

      <section id="two-step" className="card scroll-mt-20 space-y-4">
        <h2>Two-step sign-in</h2>
        <TwoStep userId={me.id} on={me.twoStep} />
      </section>

      <section id="people" className="card space-y-4">
        <h2>People who can sign in</h2>
        <ul className="divide-y divide-soil-100 text-sm">
          {users.map((u) => (
            <li key={u.id} className="flex items-center justify-between py-2">
              <span>{u.name} <span className="text-stone-500">{u.email}</span>{u.id === me.id ? " (you)" : ""}</span>
              {u.id !== me.id && !u.owner ? (
                <details>
                  <summary className="cursor-pointer min-h-9 text-sm text-clay-700 underline underline-offset-2">Remove</summary>
                  <form action={removeUser} className="mt-1"><input type="hidden" name="id" value={u.id} /><button className="btn-danger btn-small">Yes, remove</button></form>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="rounded-xl bg-soil-50 p-4">
          <h3 className="mb-1 text-sm font-semibold">Invite someone</h3>
          <InviteCode />
        </div>
        <details>
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-leaf-700">Add a person or reset their password</summary>
          <ActionForm action={addUser} submit="Save login" className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end">
            <div><label className="label" htmlFor="u-name">Name</label><input id="u-name" name="name" className="input" required /></div>
            <div><label className="label" htmlFor="u-email">Email</label><input id="u-email" name="email" type="email" className="input" required /></div>
            <div><label className="label" htmlFor="u-pw">Password (10+)</label><input id="u-pw" name="password" type="password" minLength={10} autoComplete="new-password" className="input" required /></div>
          </ActionForm>
        </details>
        <div className="rounded-xl bg-soil-50 p-4">
          <h3 className="mb-1 text-sm font-semibold">My recovery code</h3>
          <RecoveryCode hasCode={!!myRow?.code} />
        </div>
        <details>
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-leaf-700">Change my password</summary>
          <ActionForm action={changePassword} submit="Change password" className="mt-3 grid gap-3 sm:grid-cols-3 sm:items-end">
            <div><label className="label" htmlFor="cur">Current password</label><input id="cur" name="current" type="password" autoComplete="current-password" className="input" required /></div>
            <div><label className="label" htmlFor="nxt">New password (10+)</label><input id="nxt" name="next" type="password" minLength={10} autoComplete="new-password" className="input" required /></div>
          </ActionForm>
        </details>
      </section>
    </div>
  );
}
