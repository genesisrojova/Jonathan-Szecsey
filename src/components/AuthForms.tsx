"use client";

import { useActionState } from "react";
import { login, setupFirstUser, type FormState } from "@/app/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
      <button className="btn w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(setupFirstUser, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="code">Setup code</label>
        <input id="code" name="code" required className="input" />
        <p className="hint">The SETUP_CODE value set on the server.</p>
      </div>
      <div>
        <label className="label" htmlFor="name">Your name</label>
        <input id="name" name="name" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password (10+ characters)</label>
        <input id="password" name="password" type="password" minLength={10} autoComplete="new-password" required className="input" />
      </div>
      {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
      <button className="btn w-full" disabled={pending}>{pending ? "Creating…" : "Create login"}</button>
    </form>
  );
}
