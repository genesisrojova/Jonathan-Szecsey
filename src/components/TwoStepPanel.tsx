"use client";

import { useActionState, useState } from "react";
import { confirmTwoStep, forgetDevice, replaceBackupCodes, startTwoStep, turnOffTwoStep, type TwoStepState } from "@/app/actions";

type Device = { id: number; label: string; last: string; here: boolean };

const Err = ({ state }: { state: TwoStepState }) => (state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null);

/** Every change here asks for the password, so an unlocked phone isn't enough. */
function PasswordForm({ id, run, pending, state, submit, danger }: { id: string; run: (f: FormData) => void; pending: boolean; state: TwoStepState; submit: string; danger?: boolean }) {
  return (
    <form action={run} className="space-y-3">
      <div className="max-w-xs">
        <label className="label" htmlFor={id}>Your password</label>
        <input id={id} name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      <Err state={state} />
      <button className={danger ? "btn-danger" : "btn"} disabled={pending}>{pending ? "Checking…" : submit}</button>
    </form>
  );
}

function BackupCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const text = `Abundant Harvest backup codes\nEach one signs you in once if you don't have your phone.\n\n${codes.join("\n")}\n`;
  return (
    <div className="rounded-xl border border-wheat-100 bg-wheat-50 p-4">
      <p className="text-sm font-semibold">Your backup codes (shown only now)</p>
      <p className="mt-1 text-sm text-stone-600">If you lose your phone, one of these gets you in instead of the 6-digit code. Each works once. Write them down or print them, and keep them away from your phone.</p>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 font-mono text-base tracking-wider select-all sm:grid-cols-2">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn-secondary" download="abundant-harvest-backup-codes.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}>Save as a file</a>
        <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy"}</button>
      </div>
    </div>
  );
}

function Setup({ setup, run, pending, state }: { setup: { key: string; link: string; qr: string }; run: (f: FormData) => void; pending: boolean; state: TwoStepState }) {
  return (
    <ol className="space-y-6">
      <li>
        <h3 className="text-sm font-semibold">1. Get an authenticator app on your phone</h3>
        <p className="mt-1 text-sm text-stone-600">Google Authenticator is free in the App Store and on Google Play. If you already use another one, that works too.</p>
      </li>
      <li>
        <h3 className="text-sm font-semibold">2. Add Abundant Harvest to it</h3>
        <div className="md:hidden">
          <p className="mt-1 mb-3 text-sm text-stone-600">On this phone, tap the button. Your authenticator app opens and adds it.</p>
          <a href={setup.link} className="btn-secondary">Open my authenticator app</a>
        </div>
        <div className="max-md:hidden">
          <p className="mt-1 mb-3 text-sm text-stone-600">In the app, tap the plus sign, choose Scan a QR code, and point your phone at this picture.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR code to scan with your authenticator app" width={200} height={200} className="rounded-xl border border-soil-200" />
        </div>
        <details className="mt-3">
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-leaf-700">That didn&apos;t work? Type it in yourself</summary>
          <p className="text-sm text-stone-600">In the app, choose Enter a setup key. Name it Abundant Harvest and type this key:</p>
          <p className="mt-2 font-mono text-base tracking-wider break-words select-all">{setup.key}</p>
        </details>
      </li>
      <li>
        <h3 className="text-sm font-semibold">3. Type the 6-digit code the app shows</h3>
        <form action={run} className="mt-2 space-y-3">
          <div className="max-w-xs">
            <label className="sr-only" htmlFor="ts-code">6-digit code</label>
            <input id="ts-code" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000" className="input font-mono tracking-widest" />
          </div>
          <Err state={state} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={pending}>{pending ? "Checking…" : "Turn it on"}</button>
            <button className="btn-secondary" name="cancel" value="1" formNoValidate disabled={pending}>Cancel</button>
          </div>
        </form>
      </li>
    </ol>
  );
}

export function TwoStepPanel({ on, devices, codesLeft }: { on: boolean; devices: Device[]; codesLeft: number }) {
  // One state for the whole setup: password, then the key, then the backup codes.
  const [shown, setShown] = useState<string[]>();
  const [setup, runSetup, busy] = useActionState<TwoStepState, FormData>(async (prev, form) => {
    if (form.get("cancel")) return undefined;
    if (!prev?.setup) return startTwoStep(prev, form);
    const next = await confirmTwoStep(prev, form);
    if (next?.error) return { ...next, setup: prev.setup };
    setShown(next?.codes);
    return undefined;
  }, undefined);
  const [codes, runCodes, making] = useActionState<TwoStepState, FormData>(async (prev, form) => {
    const next = await replaceBackupCodes(prev, form);
    if (next?.codes) setShown(next.codes);
    return next;
  }, undefined);
  const [off, runOff, turningOff] = useActionState<TwoStepState, FormData>(turnOffTwoStep, undefined);

  if (setup?.setup) return <Setup setup={setup.setup} run={runSetup} pending={busy} state={setup} />;

  if (!on) {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-stone-600">
          When someone signs in as you on a new phone or computer, the app asks for a 6-digit code from your phone as well as your password.
          So a stolen password isn&apos;t enough. Your own devices are remembered, so you aren&apos;t asked every time.
        </p>
        <p className="text-sm">{off?.off ? "Two-step sign-in is off." : <span className="pill pill-amber">Not on yet</span>}</p>
        <PasswordForm id="ts-pw" run={runSetup} pending={busy} state={setup} submit="Set it up" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-stone-600">
        <span className="pill pill-green mr-2">On</span>
        A new phone or computer needs a code from your authenticator app as well as your password.
      </p>
      {shown ? <BackupCodes key={shown[0]} codes={shown} /> : null}
      <div>
        <h3 className="text-sm font-semibold">Devices that aren&apos;t asked for a code</h3>
        <ul className="mt-1 divide-y divide-soil-100 text-sm">
          {devices.length === 0 ? <li className="py-2 text-stone-600">None. Every sign-in asks for a code.</li> : null}
          {devices.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 py-2">
              <span>{d.label}{d.here ? " (this one)" : ""} <span className="block text-stone-500">Last sign-in {d.last}</span></span>
              {d.here ? null : (
                <form action={forgetDevice}><input type="hidden" name="id" value={d.id} /><button className="btn-secondary btn-small">Sign out</button></form>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="divide-y divide-soil-100 border-t border-soil-100">
        <details className="py-1">
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-leaf-700">I have a new phone, or lost mine</summary>
          <p className="mb-3 text-sm text-stone-600">Connect the authenticator app on your new phone. The old phone stops working, and every other device is signed out.</p>
          <PasswordForm id="ts-pw-new" run={runSetup} pending={busy} state={setup} submit="Connect a new phone" />
        </details>
        <details className="py-1">
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-leaf-700">Backup codes ({codesLeft} left)</summary>
          <p className="mb-3 text-sm text-stone-600">Lost them, or running low? Make 8 new ones. The old ones stop working.</p>
          <PasswordForm id="ts-pw-codes" run={runCodes} pending={making} state={codes} submit="Make new backup codes" />
        </details>
        <details className="py-1">
          <summary className="inline-flex min-h-10 items-center text-sm font-medium text-clay-700">Turn off two-step sign-in</summary>
          <p className="mb-3 text-sm text-stone-600">Then your password alone is enough to sign in on any device.</p>
          <PasswordForm id="ts-pw-off" run={runOff} pending={turningOff} state={off} submit="Turn it off" danger />
        </details>
      </div>
    </div>
  );
}
