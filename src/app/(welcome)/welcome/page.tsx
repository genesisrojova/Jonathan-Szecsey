import Link from "next/link";
import { sql } from "drizzle-orm";
import { changePassword, finishWelcome, saveSettings } from "@/app/actions";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/Icon";
import { MileageRates } from "@/components/MileageRates";
import { RecoveryCode } from "@/components/RecoveryCode";
import { SettingField } from "@/components/SettingField";
import { TwoStep } from "@/components/TwoStep";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { SALES_TAX_FREQUENCY } from "@/lib/constants";
import { getMileageRates, getSettings } from "@/lib/reports";
import { eq } from "drizzle-orm";

export const metadata = { title: "Set up your books" };
export const dynamic = "force-dynamic";

const STEPS = [
  { title: "Your password", intro: "Make sure only you can get in, and that you can get back in if you forget." },
  { title: "Two-step sign-in", intro: "A second lock on your books, so a password alone doesn't let anyone in." },
  { title: "Your business", intro: "This goes on every invoice the app makes for you." },
  { title: "Taxes and your CPA", intro: "Leave empty what you don't know yet. You can add it later in Settings." },
  { title: "Mileage rate", intro: "The app multiplies your miles by the IRS rate to work out your deduction." },
  { title: "Customers and prices", intro: "Add a few now so your first sale takes seconds. You can also add customers while recording a sale." },
];

/** First-time setup: one short step at a time, shown after the first sign-in. Everything can be skipped. */
export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const me = await requireUser();
  const n = Number((await searchParams).step);
  const step = Number.isInteger(n) && n >= 1 && n <= STEPS.length ? n : 1;
  const [s, rates, [counts], [mine]] = await Promise.all([
    getSettings(),
    getMileageRates(),
    db.select({ customers: sql<number>`(select count(*)::int from customers)`, prices: sql<number>`(select count(*)::int from prices)` }).from(schema.businessInfo).limit(1),
    db.select({ code: schema.users.recoveryCodeHash }).from(schema.users).where(eq(schema.users.id, me.id)),
  ]);
  const { title, intro } = STEPS[step - 1];
  const next = `/welcome?step=${step + 1}`;
  const back = encodeURIComponent(`/welcome?step=${step}`);

  const nav = (
    <div className="flex flex-wrap items-center gap-3 border-t border-soil-200 pt-5">
      {step > 1 ? <Link href={`/welcome?step=${step - 1}`} className="btn-secondary">Back</Link> : null}
      {step === 3 || step === 4 || (step === 2 && !me.twoStep) ? (
        <Link href={next} className="link text-sm">Skip this step</Link>
      ) : step < STEPS.length ? (
        <Link href={next} className="btn">Next</Link>
      ) : (
        <form action={finishWelcome}><button className="btn">Finish and open the dashboard</button></form>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh bg-soil-50">
      <header className="bg-leaf-700 pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4 sm:px-0">
          <span className="font-display text-lg font-semibold tracking-[-0.02em]">Abundant Harvest</span>
          <form action={finishWelcome}><button className="min-h-11 text-sm font-medium text-leaf-100 hover:text-white">Skip setup</button></form>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
        <div className="mb-5">
          <p className="text-sm text-stone-600">{step === 1 ? `Welcome, ${me.name}. ` : ""}Step {step} of {STEPS.length}</p>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {STEPS.map((x, i) => <span key={x.title} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-leaf-600" : "bg-soil-200"}`} />)}
          </div>
        </div>
        <section className="card space-y-6">
          <div>
            <h1>{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">{intro}</p>
          </div>

          {step === 1 ? (
            <>
              {me.choseOwnPassword ? (
                <p className="text-sm"><span className="pill pill-green">Done</span> You are using a password you chose yourself.</p>
              ) : (
                <ActionForm action={changePassword} submit="Save my password">
                  <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="current">Password you were given</label>
                      <input id="current" name="current" type="password" autoComplete="current-password" required className="input" />
                    </div>
                    <div>
                      <label className="label" htmlFor="next">Your own password (10+ characters)</label>
                      <input id="next" name="next" type="password" minLength={10} autoComplete="new-password" required className="input" />
                    </div>
                  </div>
                </ActionForm>
              )}
              <div className="rounded-xl bg-soil-50 p-4">
                <h2 className="mb-1">Recovery code</h2>
                <RecoveryCode hasCode={!!mine?.code} />
              </div>
            </>
          ) : null}

          {step === 2 ? <TwoStep userId={me.id} on={me.twoStep} /> : null}

          {step === 3 || step === 4 ? (
            <ActionForm action={saveSettings} submit="Save and continue" className="space-y-5">
              <input type="hidden" name="__next" value={next} />
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                {step === 3 ? (
                  <>
                    <SettingField name="legalName" label="Business name" value={s.legalName} hint="As registered with Georgia." />
                    <SettingField name="phone" label="Phone" value={s.phone} />
                    <SettingField name="address" label="Business address" value={s.address} />
                    <SettingField name="email" label="Business email" value={s.email} />
                    <SettingField name="paymentApps" label="Apps used to get paid" value={s.paymentApps} hint="For example Zelle, Venmo, Square." />
                  </>
                ) : (
                  <>
                    <SettingField name="taxYear" label="Tax year" value={s.taxYear} type="number" hint="The year the app opens on." />
                    <SettingField name="ein" label="EIN (federal tax ID)" value={s.ein} hint="On the letter the IRS sent when the LLC got its number." />
                    <SettingField name="cpaName" label="CPA name" value={s.cpaName} />
                    <SettingField name="cpaEmail" label="CPA email" value={s.cpaEmail} />
                    <SettingField name="salesTaxFrequency" label="Sales tax filing" value={s.salesTaxFrequency} options={SALES_TAX_FREQUENCY} hint="Keep Not registered unless the CPA told you to register." />
                  </>
                )}
              </div>
            </ActionForm>
          ) : null}

          {step === 5 ? <MileageRates rates={rates} /> : null}

          {step === 6 ? (
            <ul className="divide-y divide-soil-100">
              {[
                { icon: "customers", label: "Customers", count: counts?.customers ?? 0, href: `/new/customers?back=${back}`, add: "Add a customer" },
                { icon: "prices", label: "Price list items", count: counts?.prices ?? 0, href: `/new/prices?back=${back}`, add: "Add an item" },
              ].map((x) => (
                <li key={x.label} className="flex flex-wrap items-center gap-3 py-3">
                  <Icon name={x.icon} className="h-6 w-6 text-leaf-700" />
                  <span className="flex-1 text-sm"><strong className="font-semibold text-leaf-900">{x.label}</strong><span className="block text-stone-600">{x.count ? `${x.count} added` : "None yet"}</span></span>
                  <Link href={x.href} className="btn-secondary">{x.add}</Link>
                </li>
              ))}
            </ul>
          ) : null}

          {nav}
        </section>
      </main>
    </div>
  );
}
