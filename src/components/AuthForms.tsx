"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { checkSignInCode, login, recoverWithCode, requestPasswordReset, resetPassword, signUp, type FormState } from "@/app/actions";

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
      <p className="text-center text-sm"><Link href="/forgot" className="link">Forgot your password?</Link></p>
    </form>
  );
}

const Msg = ({ state }: { state: FormState }) =>
  state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : state?.ok ? <p className="text-sm text-leaf-700" role="status">{state.ok}</p> : null;

/** The second step on a new device: the authenticator app's code, or a backup code. */
export function CodeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(checkSignInCode, undefined);
  const [backup, setBackup] = useState(false);
  return (
    // onSubmit rather than action: React clears an action's form after a wrong code, which would tick "remember" again.
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => action(form));
      }}
      className="space-y-4"
    >
      <div>
        <label className="label" htmlFor="c-code">{backup ? "Backup code" : "6-digit code"}</label>
        <input
          key={backup ? "backup" : "app"} id="c-code" name="code" required autoFocus
          {...(backup
            ? { autoComplete: "off", autoCapitalize: "characters", placeholder: "XXXX-XXXX-XXXX", className: "input font-mono" }
            : { autoComplete: "one-time-code", inputMode: "numeric" as const, maxLength: 7, placeholder: "000000", className: "input font-mono tracking-widest" })}
        />
        <p className="hint">{backup ? "One of the codes you saved when you turned this on. Each works once." : "Open the authenticator app on your phone and look for Abundant Harvest."}</p>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="remember" defaultChecked className="mt-0.5 shrink-0" />
        <span>This is my own phone or computer. Don&apos;t ask here again.<span className="block text-stone-500">Untick this on a borrowed one.</span></span>
      </label>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Checking…" : "Continue"}</button>
      <p className="text-center text-sm">
        <button type="button" className="link min-h-10" onClick={() => setBackup(!backup)}>{backup ? "Use my authenticator app" : "I don't have my phone"}</button>
      </p>
      {backup ? <p className="text-center text-sm text-stone-600">No backup codes? Sign in on a phone or computer you already use, or ask your app support person.</p> : null}
    </form>
  );
}

export function ForgotEmailForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="f-email">Your email</label>
        <input id="f-email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Sending…" : "Email me a reset link"}</button>
    </form>
  );
}

export function RecoveryCodeForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(recoverWithCode, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="r-email">Your email</label>
        <input id="r-email" name="email" type="email" autoComplete="username" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="r-code">Recovery code</label>
        <input id="r-code" name="code" required autoComplete="off" autoCapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" className="input font-mono" />
        <p className="hint">The code you saved from Settings. It works once.</p>
      </div>
      <div>
        <label className="label" htmlFor="r-pw">New password (10+ characters)</label>
        <input id="r-pw" name="password" type="password" minLength={10} autoComplete="new-password" required className="input" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Checking…" : "Set new password"}</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="n-pw">New password (10+ characters)</label>
        <input id="n-pw" name="password" type="password" minLength={10} autoComplete="new-password" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="n-pw2">Type it again</label>
        <input id="n-pw2" name="confirm" type="password" minLength={10} autoComplete="new-password" required className="input" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Saving…" : "Save new password"}</button>
    </form>
  );
}

/** "New here?" A new login always needs a code. `first` is the very first login, made with the server's setup code. */
export function SignUpForm({ first }: { first?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="s-code">{first ? "Setup code" : "Invite code"}</label>
        <input id="s-code" name="code" required autoComplete="off" autoCapitalize={first ? "none" : "characters"} placeholder={first ? undefined : "XXXX-XXXX-XXXX-XXXX-XXXX"} className="input font-mono" />
        <p className="hint">{first ? "The SETUP_CODE value set on the server." : "From someone who already uses the app. They make it in Settings. It works once, for 7 days."}</p>
      </div>
      <div>
        <label className="label" htmlFor="s-name">Your name</label>
        <input id="s-name" name="name" required autoComplete="name" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="s-email">Your email</label>
        <input id="s-email" name="email" type="email" required autoComplete="username" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="s-pw">Choose a password (10+ characters)</label>
        <input id="s-pw" name="password" type="password" minLength={10} autoComplete="new-password" required className="input" />
      </div>
      <Msg state={state} />
      <button className="btn w-full" disabled={pending}>{pending ? "Creating…" : "Create my login"}</button>
    </form>
  );
}
