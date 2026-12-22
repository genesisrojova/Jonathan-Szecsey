"use client";

import { useActionState } from "react";
import { createInvite, type FormState } from "@/app/actions";

/** Makes a one-time code that lets someone create their own login from the sign-in page. */
export function InviteCode() {
  const [state, run, pending] = useActionState<FormState, FormData>(createInvite, undefined);
  return (
    <form action={run} className="space-y-3">
      <p className="text-sm text-stone-600">
        Give this code to someone you trust. On the sign-in page they tap New here, type the code and choose their own password.
        They will see and change the same books as you.
      </p>
      {state?.ok ? (
        <div className="rounded-xl border border-wheat-100 bg-wheat-50 p-3">
          <p className="text-sm font-semibold">Invite code (shown only now):</p>
          <p className="mt-1 font-mono text-base tracking-wider break-all select-all">{state.ok}</p>
          <p className="hint">Works once, for 7 days.</p>
        </div>
      ) : null}
      {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
      <button className="btn-secondary" disabled={pending}>{pending ? "Making…" : state?.ok ? "Make another code" : "Make an invite code"}</button>
    </form>
  );
}
