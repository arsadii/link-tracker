"use client";

import { useActionState } from "react";
import { resendVerificationEmail } from "@/lib/auth";

export function VerifyEmailForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const [state, action, pending] = useActionState(resendVerificationEmail, undefined);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-foreground">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          defaultValue={defaultEmail}
          className="mt-1 block w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-[var(--focus)]"
          placeholder="you@example.com"
          aria-describedby="email-error"
        />
        {state?.errors?.email && (
          <p id="email-error" className="mt-1 text-sm text-danger">
            {state.errors.email[0]}
          </p>
        )}
      </div>

      {state?.message && (
        <p
          role="status"
          aria-live="polite"
          className={`text-sm ${state.success ? "text-accent" : "text-danger"}`}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {pending ? "Sending..." : "Resend verification link"}
      </button>

      <p className="text-center text-xs text-muted">
        In this demo the verification link is printed in the server console.
      </p>
    </form>
  );
}
