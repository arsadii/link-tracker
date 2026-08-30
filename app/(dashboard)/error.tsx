"use client";

import { useEffect } from "react";
import { Card } from "./components/ui/card";
import { Button } from "./components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="py-12 flex justify-center">
      <Card className="p-8 text-center max-w-md w-full space-y-3">
        <div className="mx-auto size-10 rounded-full bg-danger-soft flex items-center justify-center text-danger">!</div>
        <h2 className="text-lg font-semibold text-foreground">Something went wrong</h2>
        <p className="text-sm text-muted">{error.message || "An unexpected error occurred."}</p>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
            Reload
          </Button>
          <Button size="sm" onClick={() => reset()}>
            Try again
          </Button>
        </div>
      </Card>
    </div>
  );
}
