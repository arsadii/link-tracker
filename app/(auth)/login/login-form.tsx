"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/lib/auth";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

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

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          className="mt-1 block w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-[var(--focus)]"
          placeholder="••••••••"
          aria-describedby="password-error"
        />
        {state?.errors?.password && (
          <p id="password-error" className="mt-1 text-sm text-danger">
            {state.errors.password[0]}
          </p>
        )}
      </div>

      {state?.message && (
        <p className="text-sm text-danger" role="alert">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {pending ? "Logging in..." : "Log in"}
      </button>

      <p className="text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
          Sign up
        </Link>
      </p>

      <p className="text-center text-xs text-muted">
        <Link href="/verify-email" className="underline underline-offset-4 hover:text-accent">
          Need a new verification link?
        </Link>
      </p>
    </form>
  );
}
