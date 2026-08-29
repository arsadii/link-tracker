"use client";

import { useActionState, useState } from "react";
import { updateLink } from "@/app/(dashboard)/dashboard/actions";
import type { LinkFormState } from "@/lib/definitions";

export function EditLinkForm({
  linkId,
  initialTargetUrl,
  slug,
}: {
  linkId: string;
  initialTargetUrl: string;
  slug: string;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const boundAction = updateLink.bind(null, linkId);
  const [state, formAction, isPending] = useActionState(boundAction, undefined as LinkFormState);

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="rounded-md border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        Edit
      </button>
    );
  }

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="slug" value={slug} readOnly aria-hidden />
      <input
        name="targetUrl"
        defaultValue={initialTargetUrl}
        placeholder="https://example.com"
        required
        className="w-48 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-xs"
      />
      <button
        type="submit"
        disabled={isPending}
        className="rounded-md bg-zinc-900 dark:bg-zinc-100 px-2 py-1 text-xs font-medium text-white dark:text-zinc-900 disabled:opacity-50"
      >
        {isPending ? "Saving..." : "Save"}
      </button>
      <button
        type="button"
        onClick={() => setIsEditing(false)}
        className="rounded-md border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-xs"
      >
        Cancel
      </button>
      {state?.errors?.targetUrl && (
        <span className="text-xs text-red-600">{state.errors.targetUrl.join(", ")}</span>
      )}
      {state?.errors?.slug && (
        <span className="text-xs text-red-600">{state.errors.slug.join(", ")}</span>
      )}
      {state?.message && !state.success && (
        <span className="text-xs text-red-600">{state.message}</span>
      )}
    </form>
  );
}
