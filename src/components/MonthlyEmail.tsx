"use client";

import { useState } from "react";
import { EmailFiles } from "./EmailFiles";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export function MonthlyEmail({
  year,
  defaultMonth,
  to,
  totalIn,
  totalOut,
  profit,
  businessName,
}: {
  year: number;
  defaultMonth: number;
  to: string | null;
  totalIn: number[];
  totalOut: number[];
  profit: number[];
  businessName: string;
}) {
  const [month, setMonth] = useState(defaultMonth);
  const mm = String(month + 1).padStart(2, "0");
  const body = [
    `Hi,`,
    ``,
    `Here are the ${FULL[month]} ${year} books for ${businessName}.`,
    `Money in: ${usd(totalIn[month])}`,
    `Money out: ${usd(totalOut[month])}`,
    `Profit: ${usd(profit[month])}`,
    ``,
    `Attached: the monthly summary (Excel) and that month's receipts (zip).`,
    ``,
    `Jonathan`,
  ].join("\n");
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div>
        <label className="label" htmlFor="email-month">Month</label>
        <select id="email-month" value={month} onChange={(e) => setMonth(Number(e.target.value))} className="input w-40">
          {MONTHS.map((m, i) => (
            <option key={m} value={i}>{m} {year}</option>
          ))}
        </select>
      </div>
      <div className="sm:pt-6">
        <EmailFiles
          key={month}
          label="Email monthly summary"
          to={to}
          subject={`${businessName} books: ${FULL[month]} ${year}`}
          body={body}
          attachments={[
            { url: `/export/month?year=${year}&month=${month + 1}`, fileName: `Abundant-Harvest-${MONTHS[month]}-${year}.xlsx`, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            { url: `/export/receipts?year=${year}&month=${month + 1}`, fileName: `Abundant-Harvest-Receipts-${year}-${mm}.zip`, type: "application/zip" },
          ]}
        />
      </div>
    </div>
  );
}
