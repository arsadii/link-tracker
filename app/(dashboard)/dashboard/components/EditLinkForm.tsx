"use client";

import { useActionState, useState } from "react";
import { updateLink } from "@/app/(dashboard)/dashboard/actions";
import type { LinkFormState } from "@/lib/definitions";
import { Button } from "@/app/(dashboard)/components/ui/button";
import { Input } from "@/app/(dashboard)/components/ui/input";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/app/(dashboard)/components/ui/dialog";

export function EditLinkForm({
  linkId,
  initialTargetUrl,
  slug,
}: {
  linkId: string;
  initialTargetUrl: string;
  slug: string;
}) {
  const [open, setOpen] = useState(false);
  const boundAction = updateLink.bind(null, linkId);
  const [state, formAction, isPending] = useActionState(boundAction, undefined as LinkFormState);

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Edit
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader>
          <DialogTitle>Edit /{slug}</DialogTitle>
          <DialogDescription>Update the destination URL. Slug is immutable.</DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="slug" value={slug} readOnly aria-hidden />
          <div className="space-y-1.5">
            <label htmlFor={`targetUrl-${linkId}`} className="text-xs font-medium text-foreground">
              Target URL
            </label>
            <Input
              id={`targetUrl-${linkId}`}
              name="targetUrl"
              defaultValue={initialTargetUrl}
              placeholder="https://example.com"
              required
              error={Boolean(state?.errors?.targetUrl)}
            />
            {state?.errors?.targetUrl && (
              <span className="text-xs text-danger" role="alert">
                {state.errors.targetUrl.join(", ")}
              </span>
            )}
            {state?.errors?.slug && (
              <span className="text-xs text-danger" role="alert">
                {state.errors.slug.join(", ")}
              </span>
            )}
            {state?.message && !state.success && (
              <span className="text-xs text-danger" role="alert">
                {state.message}
              </span>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={isPending}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </>
  );
}
