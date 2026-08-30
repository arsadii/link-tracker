"use client";

import { useState, useCallback } from "react";
import { Button } from "./ui/button";
import { QrDialog } from "./QrDialog";
import { buildShortUrl } from "@/lib/qr";

export function QrButton({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [shortUrl, setShortUrl] = useState("");

  const handleOpen = useCallback(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = buildShortUrl(origin || "https://example.com", slug);
    setShortUrl(url);
    setOpen(true);
  }, [slug]);

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleOpen}
        aria-label={`Show QR for /${slug}`}
        data-testid={`qr-button-${slug}`}
        className="gap-1.5"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3M20 14h1M14 17h1" />
        </svg>
        QR
      </Button>
      <QrDialog open={open} onOpenChange={setOpen} slug={slug} shortUrl={shortUrl} />
    </>
  );
}
