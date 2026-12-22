"use client";

import { useActionState } from "react";
import { createRecoveryCode, type FormState } from "@/app/actions";

/** Makes a new recovery code and shows it once. */
export function RecoveryCode({ hasCode }: { hasCode: boolean }) {
  const [state, run, pending] = useActionState<FormState, FormData>(createRecoveryCode, undefined);
  const code = state?.ok;
  return (
    <form action={run} className="space-y-3">
      <p className="text-sm text-stone-600">
        If you forget your password, this code lets you choose a new one on the sign-in page. Write it down or save it in your phone&apos;s
        password app. It works once; make a new one after you use it.
      </p>
      {code ? (
        <div className="rounded-xl border border-wheat-100 bg-wheat-50 p-3">
          <p className="text-sm font-semibold">Your recovery code (shown only now):</p>
          <p className="mt-1 font-mono text-lg tracking-wider select-all">{code}</p>
          <p className="hint">Any older code no longer works.</p>
        </div>
      ) : (
        <p className="text-sm">{hasCode ? "You have a recovery code saved." : <span className="pill pill-amber">No recovery code yet</span>}</p>
      )}
      {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
      <button className="btn-secondary" disabled={pending}>{pending ? "Making…" : hasCode || code ? "Make a new code" : "Make my recovery code"}</button>
    </form>
  );
}
