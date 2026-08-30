"use client";

import { deleteLink } from "@/app/(dashboard)/dashboard/actions";
import { useState, useTransition } from "react";
import { Button } from "@/app/(dashboard)/components/ui/button";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/app/(dashboard)/components/ui/dialog";

export function DeleteLinkButton({ linkId }: { linkId: string }) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteLink(linkId);
      if (result.success) {
        window.location.reload();
      } else {
        setMessage(result.message ?? "Failed to delete");
      }
    });
  }

  return (
    <>
      <Button type="button" variant="danger" size="sm" onClick={() => setOpen(true)} disabled={isPending}>
        {isPending ? "Deleting..." : "Delete"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>Delete this link?</DialogTitle>
          <DialogDescription>Associated clicks will be removed. This cannot be undone.</DialogDescription>
        </DialogHeader>
        {message && (
          <p className="text-xs text-danger" role="alert">
            {message}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="sm" onClick={handleDelete} loading={isPending}>
            Delete
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
