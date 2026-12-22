import type { Settings } from "@/lib/reports";

/** One business setting. Saved by saveSettings, which only changes the settings on the form. */
export function SettingField({ name, label, value, hint, type = "text", options }: { name: string; label: string; value: unknown; hint?: string; type?: string; options?: string[] }) {
  const v = value == null ? "" : String(value);
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {options ? (
        <select id={name} name={name} defaultValue={v} className="input">
          <option value="">Choose…</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input id={name} name={name} type={type} defaultValue={v} className="input" inputMode={type === "number" ? "decimal" : undefined} step={type === "number" ? "any" : undefined} />
      )}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/** The three rates behind the rough tax set-aside. */
export function RateFields({ s }: { s: Settings }) {
  return (
    <>
      <SettingField name="seTaxRate" label="Self-employment tax rate" value={s.seTaxRate} type="number" hint="0.153 = 15.3%, applied to 92.35% of profit. CPA to confirm." />
      <SettingField name="federalRate" label="Federal income tax rate (rough guess)" value={s.federalRate} type="number" hint="GUESS (0.12). The CPA should set this from Jonathan's real bracket." />
      <SettingField name="stateRate" label="Georgia income tax rate" value={s.stateRate} type="number" hint="0.04865 assumed for 2027 (4.99% in 2026, dropping 0.125% a year). CPA to confirm." />
    </>
  );
}
