import Link from "next/link";
import { checks, getYear, loadYear, monthlySummary } from "@/lib/reports";
import { requireUser } from "@/lib/auth";
import { BUSINESS_NAME } from "@/lib/constants";
import { todayISO } from "@/lib/format";
import { attentionItems } from "@/lib/attention";
import { DashboardHeader } from "@/components/DashboardTabs";
import { MonthlyEmail } from "@/components/MonthlyEmail";
import { SettingsPanel } from "@/components/SettingsPanel";
import { SettingField } from "@/components/SettingField";
import { AttentionList } from "@/components/AttentionList";

export const metadata = { title: "To-do and email" };

export default async function DashboardToDo() {
  const me = await requireUser();
  const year = await getYear();
  const d = await loadYear(year);
  const m = monthlySummary(d);
  const todo = attentionItems(checks(d), me.twoStep);
  // Default to last month when viewing this year.
  const [ty, tm] = todayISO().split("-").map(Number);
  const defaultMonth = year === ty ? Math.max(0, tm - 2) : year < ty ? 11 : 0;

  return (
    <div className="space-y-6">
      <DashboardHeader year={year} />

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-x-12">
        <section className="lg:row-span-2">
          <h2 className="mb-2">Needs attention</h2>
          <AttentionList items={todo} />
        </section>

        <section className="rounded-2xl bg-soil-50 p-5 sm:p-6">
          <h2>Send by email</h2>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-stone-600">
            A month&apos;s summary and receipts, for your bookkeeper or your records.
            {" "}For the CPA, use the <Link href="/cpa" className="link">CPA packet</Link>.
          </p>
          <MonthlyEmail
            year={year}
            defaultMonth={defaultMonth}
            to={d.settings.bookkeeperEmail}
            totalIn={m.totalIn}
            totalOut={m.totalOut}
            profit={m.profit}
            businessName={BUSINESS_NAME}
          />
          <SettingsPanel title="Who gets the monthly summary" plain>
            <SettingField name="bookkeeperEmail" label="Email for monthly summaries" value={d.settings.bookkeeperEmail} type="email" />
          </SettingsPanel>
        </section>

        <section>
          <h2 className="mb-2">Jonathan&apos;s 3 habits</h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-leaf-700 text-stone-700">
            <li><strong>Every purchase:</strong> pay with the business card, add the expense, snap the receipt.</li>
            <li><strong>Every Thursday:</strong> add a sale for each delivery, then the trip for the miles.</li>
            <li><strong>By the 10th:</strong> check last month against the bank and card statements, then email it.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
