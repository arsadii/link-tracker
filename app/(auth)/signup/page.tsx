import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Sign up — Affiliate Tracker",
};

export default function SignupPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Create an account
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Enter your details to get started
        </p>
      </div>
      <SignupForm />
    </div>
  );
}
