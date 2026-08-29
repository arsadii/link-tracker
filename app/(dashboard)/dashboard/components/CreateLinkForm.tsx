"use client";

import { useActionState } from "react";
import { createLink } from "@/app/(dashboard)/dashboard/actions";
import type { LinkFormState } from "@/lib/definitions";

const initialState: LinkFormState = undefined;

export function CreateLinkForm() {
  const [state, formAction, isPending] = useActionState(createLink, initialState);

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-950">
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Create new link</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="slug" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Slug (3–32, a-z0-9 + hyphen)
          </label>
          <input
            id="slug"
            name="slug"
            placeholder="promo"
            required
            className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
          />
          {state?.errors?.slug && (
            <p className="text-xs text-red-600">{state.errors.slug.join(", ")}</p>
          )}
        </div>
        <div className="space-y-1">
          <label htmlFor="targetUrl" className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Target URL (https only)
          </label>
          <input
            id="targetUrl"
            name="targetUrl"
            placeholder="https://example.com/landing"
            required
            className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm"
          />
          {state?.errors?.targetUrl && (
            <p className="text-xs text-red-600">{state.errors.targetUrl.join(", ")}</p>
          )}
        </div>
      </div>
      {state?.message && !state.success && (
        <p className="text-sm text-red-600">{state.message}</p>
      )}
      {state?.success && state.message && (
        <p className="text-sm text-green-600">{state.message}</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-sm font-medium text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50"
      >
        {isPending ? "Creating..." : "Create Link"}
      </button>
    </form>
  );
}
