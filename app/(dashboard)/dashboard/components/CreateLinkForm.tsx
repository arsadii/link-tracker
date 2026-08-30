"use client";

import { useActionState } from "react";
import { createLink } from "@/app/(dashboard)/dashboard/actions";
import type { LinkFormState } from "@/lib/definitions";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/app/(dashboard)/components/ui/card";
import { Input } from "@/app/(dashboard)/components/ui/input";
import { Button } from "@/app/(dashboard)/components/ui/button";

const initialState: LinkFormState = undefined;

export function CreateLinkForm() {
  const [state, formAction, isPending] = useActionState(createLink, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create new link</CardTitle>
        <CardDescription>Claim a short slug and point it at any https URL.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="slug" className="text-xs font-medium text-foreground">
                Slug <span className="text-muted font-normal">(3–32, a-z0-9 + hyphen)</span>
              </label>
              <Input
                id="slug"
                name="slug"
                placeholder="promo"
                required
                error={Boolean(state?.errors?.slug)}
                aria-describedby={state?.errors?.slug ? "slug-error" : undefined}
              />
              {state?.errors?.slug && (
                <p id="slug-error" className="text-xs text-danger" role="alert">
                  {state.errors.slug.join(", ")}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="targetUrl" className="text-xs font-medium text-foreground">
                Target URL <span className="text-muted font-normal">(https only)</span>
              </label>
              <Input
                id="targetUrl"
                name="targetUrl"
                placeholder="https://example.com/landing"
                required
                error={Boolean(state?.errors?.targetUrl)}
                aria-describedby={state?.errors?.targetUrl ? "targetUrl-error" : undefined}
              />
              {state?.errors?.targetUrl && (
                <p id="targetUrl-error" className="text-xs text-danger" role="alert">
                  {state.errors.targetUrl.join(", ")}
                </p>
              )}
            </div>
          </div>
          {state?.message && !state.success && (
            <p className="text-sm text-danger" role="alert">
              {state.message}
            </p>
          )}
          {state?.success && state.message && (
            <p className="text-sm text-success" role="status">
              {state.message}
            </p>
          )}
          <Button type="submit" loading={isPending} className="w-full sm:w-auto">
            {isPending ? "Creating..." : "Create Link"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
