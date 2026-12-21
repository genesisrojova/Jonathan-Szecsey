import Link from "next/link";
import { checks, getYear, loadYear, monthlySummary } from "@/lib/reports";
import { todayISO } from "@/lib/format";
import { attentionItems, pillClass } from "@/lib/attention";
import { DashboardHeader } from "@/components/DashboardTabs";
import { MonthlyEmail } from "@/components/MonthlyEmail";
import { Icon } from "@/components/Icon";

export const metadata = { title: "To-do and email" };

export default async function DashboardToDo() {
  const year = await getYear();
  const d = await loadYear(year);
  const m = monthlySummary(d);
  const todo = attentionItems(checks(d));
  // Default to last month when viewing this year.
  const [ty, tm] = todayISO().split("-").map(Number);
  const defaultMonth = year === ty ? Math.max(0, tm - 2) : year < ty ? 11 : 0;

  return (
    <div className="space-y-4">
      <DashboardHeader year={year} />

      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <section className="card py-3 sm:py-4 lg:row-span-2">
          <h2 className="mb-2 font-semibold">Needs attention</h2>
          {todo.length === 0 ? (
            <p className="text-sm text-leaf-700">All clear.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {todo.map((t) => (
                <li key={t.text}><Link href={t.href} className={`pill ${pillClass(t.tone)} hover:underline`}>{t.text}</Link></li>
              ))}
            </ul>
          )}
        </section>

        <section className="card py-3 sm:py-4">
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><Icon name="mail" className="h-4 w-4 text-sky-600" />Send by email</h2>
          <p className="mb-2 text-sm text-stone-600">
            A month&apos;s summary and receipts, for your bookkeeper or your records.
            {d.settings.bookkeeperEmail ? null : <> Add the email in <Link href="/settings" className="link">Settings</Link>.</>}
            {" "}For the CPA, use the <Link href="/cpa" className="link">CPA packet</Link>.
          </p>
          <MonthlyEmail
            year={year}
            defaultMonth={defaultMonth}
            to={d.settings.bookkeeperEmail}
            totalIn={m.totalIn}
            totalOut={m.totalOut}
            profit={m.profit}
            businessName={d.settings.legalName ?? "Abundant Harvest LLC"}
          />
        </section>

        <section className="card py-3 text-sm sm:py-4">
          <h2 className="mb-1.5 font-semibold">Jonathan&apos;s 3 habits</h2>
          <ol className="list-decimal space-y-0.5 pl-5 text-stone-700">
            <li><strong>Every purchase:</strong> pay with the business card, tap + Expense, snap the receipt.</li>
            <li><strong>Every Thursday:</strong> add each delivery (+ Sale) and the miles (+ Trip).</li>
            <li><strong>By the 10th:</strong> check last month against the bank and card statements, then email it.</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
