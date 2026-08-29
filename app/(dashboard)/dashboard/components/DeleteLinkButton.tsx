"use client";

import { deleteLink } from "@/app/(dashboard)/dashboard/actions";
import { useState, useTransition } from "react";

export function DeleteLinkButton({ linkId }: { linkId: string }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function handleDelete() {
    if (!confirm("Delete this link? Associated clicks will be removed. This cannot be undone.")) return;
    startTransition(async () => {
      const result = await deleteLink(linkId);
      if (result.success) {
        // revalidation handled server-side; page will refresh on next navigation
        // force reload to reflect deletion quickly
        window.location.reload();
      } else {
        setMessage(result.message ?? "Failed to delete");
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="rounded-md border border-red-200 dark:border-red-900 px-2 py-1 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50"
      >
        {isPending ? "Deleting..." : "Delete"}
      </button>
      {message && <span className="text-xs text-red-600">{message}</span>}
    </div>
  );
}
