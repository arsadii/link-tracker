import Link from "next/link";
import { Card } from "@/app/(dashboard)/components/ui/card";
import { Button } from "@/app/(dashboard)/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-12 flex justify-center">
      <Card className="p-8 text-center max-w-md w-full space-y-3">
        <div className="mx-auto size-10 rounded-full bg-danger-soft flex items-center justify-center text-danger" aria-hidden>
          !
        </div>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">Link not found</h2>
        <p className="text-sm text-muted">The requested link does not exist or you don&apos;t have permission to view it.</p>
        <Link href="/dashboard" className="inline-block">
          <Button variant="secondary" size="sm">
            ← Back to dashboard
          </Button>
        </Link>
      </Card>
    </div>
  );
}
