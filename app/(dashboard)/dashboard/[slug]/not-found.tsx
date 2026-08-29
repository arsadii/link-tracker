import Link from "next/link";

export default function NotFound() {
  return (
    <div className="space-y-4 text-center py-12">
      <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Link not found</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        The requested link does not exist or you don&apos;t have permission to view it.
      </p>
      <Link href="/dashboard" className="inline-block text-sm text-zinc-600 hover:underline">
        ← Back to dashboard
      </Link>
    </div>
  );
}
