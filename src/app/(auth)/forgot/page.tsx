import Link from "next/link";
import { ForgotEmailForm, RecoveryCodeForm } from "@/components/AuthForms";
import { emailConfigured } from "@/lib/mailer";

export const metadata = { title: "Forgot password" };

export default function ForgotPage() {
  const email = emailConfigured();
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Forgot your password?</h2>
      {email ? (
        <>
          <ForgotEmailForm />
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-leaf-700">Use a recovery code instead</summary>
            <div className="mt-3"><RecoveryCodeForm /></div>
          </details>
        </>
      ) : (
        <>
          <p className="text-sm text-stone-600">Enter the recovery code you saved from Settings to choose a new password.</p>
          <RecoveryCodeForm />
          <p className="text-sm text-stone-600">No recovery code? Ask your app support person to reset your password.</p>
        </>
      )}
      <p className="text-center text-sm"><Link href="/login" className="link">Back to sign in</Link></p>
    </div>
  );
}
