import type { Metadata } from "next";
import Link from "next/link";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = {
  title: "Verify email — Affiliate Tracker",
};

type QueryValue = string | string[] | undefined;

function first(value: QueryValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    email?: QueryValue;
    error?: QueryValue;
    sent?: QueryValue;
    unverified?: QueryValue;
  }>;
}) {
  const params = await searchParams;
  const email = first(params.email) ?? "";
  const sent = first(params.sent) === "1";
  const unverified = first(params.unverified) === "1";
  const error = first(params.error);

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Verify your email</h1>
        <p className="text-sm text-muted">
          {sent
            ? "Your account is ready — open the verification link to activate it."
            : unverified
              ? "Verify your email before logging in."
              : "Request a new verification link below."}
        </p>
      </div>

      {email && (
        <p className="rounded-[var(--radius-control)] border border-border bg-background px-3 py-2 text-center text-sm text-foreground">
          Verification link sent to <span className="font-medium">{email}</span>
        </p>
      )}

      {error === "invalid" && (
        <p role="alert" className="text-sm text-danger">
          That link is invalid or has expired. Request a new one below.
        </p>
      )}

      <VerifyEmailForm defaultEmail={email} />

      <p className="text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:text-accent">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
