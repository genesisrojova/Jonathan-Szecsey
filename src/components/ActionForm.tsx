"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function ActionForm({
  action,
  children,
  submit,
  className,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit: string;
  className?: string;
}) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, undefined);
  return (
    <form action={run} className={className ?? "space-y-4"}>
      {children}
      <div className="flex min-h-11 flex-wrap items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Saving…" : submit}</button>
        {state?.error ? <span className="text-sm text-clay-700" role="alert">{state.error}</span> : null}
        {state?.ok ? <span className="text-sm text-leaf-700" role="status">{state.ok}</span> : null}
      </div>
    </form>
  );
}
