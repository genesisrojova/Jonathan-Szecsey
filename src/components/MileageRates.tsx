import { addMileageRate, deleteMileageRate } from "@/app/actions";
import { fmtDate } from "@/lib/format";
import { ActionForm } from "./ActionForm";

/** The IRS rates and a form to add the next one. Shown on Mileage, in Settings and in the first-time setup. */
export function MileageRates({ rates }: { rates: { id: number; startsOn: string; ratePerMile: number; source: string | null }[] }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">Each trip uses the latest rate that started on or before its date. Add the 2027 rate when the IRS publishes it.</p>
      <ul className="divide-y divide-soil-100 text-sm">
        {rates.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>From <strong>{fmtDate(r.startsOn)}</strong>: ${r.ratePerMile} per mile <span className="text-stone-500">{r.source}</span></span>
            <details>
              <summary className="min-h-9 text-sm text-clay-700 underline underline-offset-2">Remove</summary>
              <form action={deleteMileageRate} className="mt-1"><input type="hidden" name="id" value={r.id} /><button className="btn-danger btn-small">Yes, remove</button></form>
            </details>
          </li>
        ))}
      </ul>
      <ActionForm action={addMileageRate} submit="Add rate" className="grid gap-3 sm:grid-cols-4 sm:items-end">
        <div><label className="label" htmlFor="startsOn">Starts on</label><input id="startsOn" name="startsOn" type="date" className="input" required /></div>
        <div><label className="label" htmlFor="rate">$ per mile</label><input id="rate" name="rate" inputMode="decimal" placeholder="0.725" className="input" required /></div>
        <div><label className="label" htmlFor="source">Source</label><input id="source" name="source" placeholder="IRS notice" className="input" /></div>
      </ActionForm>
    </div>
  );
}
