"use client";

import { useState } from "react";
import type { Field } from "@/lib/entities";
import { FileInput } from "./FileInput";

const isWide = (f: Field) => f.type === "textarea" || f.type === "file";

function Labelled({ id, label, required, hint, wide, children }: { id: string; label: string; required?: boolean; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={id}>
        {label}
        {required ? <span className="text-clay-700"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

/**
 * One field of a record form. `prefix` keeps the names apart when two forms share a page
 * (a new customer inside a sale).
 */
export function FormField({ field: f, value, otherName, prefix = "" }: { field: Field; value: string; otherName?: string; prefix?: string }) {
  const id = prefix + f.name;
  if (f.type === "file") {
    return (
      <div className="sm:col-span-2">
        <FileInput name={id} label={f.label} existingId={value ? Number(value) : null} />
      </div>
    );
  }
  if (f.type === "select") return <SelectField field={f} id={id} value={value} otherName={otherName} />;

  const common = { id, name: id, required: f.required, defaultValue: value, placeholder: f.placeholder, className: "input" };
  const numeric = f.type === "money" || f.type === "number";
  return (
    <Labelled id={id} label={f.label} required={f.required} hint={f.hint} wide={isWide(f)}>
      {f.type === "textarea" ? (
        <textarea {...common} rows={2} />
      ) : (
        <input
          {...common}
          type={f.type === "date" ? "date" : numeric ? "number" : "text"}
          inputMode={numeric ? "decimal" : undefined}
          step={f.type === "money" ? "0.01" : f.type === "number" ? (f.step ?? "0.1") : undefined}
          min={numeric ? 0 : undefined}
        />
      )}
    </Labelled>
  );
}

/** A list to choose from. Picking "Other" opens a box to type the name. */
function SelectField({ field: f, id, value, otherName }: { field: Field; id: string; value: string; otherName?: string }) {
  const options = [...(f.options ?? [])];
  const { other } = f;
  if (other && !options.includes(other.option)) options.push(other.option);
  // A name saved in the field itself shows as "Other" with the name in the box.
  const typed = !!other && !other.column && !!value && !options.includes(value);
  // Any other value that is no longer on the list is kept instead of dropped.
  if (value && !typed && !options.includes(value)) options.push(value);

  const start = typed ? other.option : value;
  const name = typed ? value : (otherName ?? "");
  const [picked, setPicked] = useState(start);
  const open = !!other && picked === other.option;
  const noBlank = f.virtual; // the type of entry always has an answer

  return (
    <>
      <Labelled id={id} label={f.label} required={f.required} hint={f.hint}>
        <select id={id} name={id} required={f.required} value={picked} onChange={(e) => setPicked(e.target.value)} className="input">
          {noBlank ? null : <option value="">Choose…</option>}
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </Labelled>
      {open ? (
        // Entries saved before names could be typed may stay a plain "Other".
        <Labelled id={`${id}__other`} label={other.label} required={start !== other.option || !!name}>
          <input
            id={`${id}__other`}
            name={`${id}__other`}
            defaultValue={name}
            required={start !== other.option || !!name}
            autoFocus={start !== other.option}
            maxLength={200}
            placeholder={other.placeholder}
            className="input"
          />
        </Labelled>
      ) : null}
    </>
  );
}
