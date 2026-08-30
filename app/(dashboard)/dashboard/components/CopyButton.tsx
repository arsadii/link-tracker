"use client";

import { useState } from "react";
import { Button } from "@/app/(dashboard)/components/ui/button";

export function CopyButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const shortUrl = `${window.location.origin}/${slug}`;
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement("textarea");
      el.value = shortUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <Button
      type="button"
      variant={copied ? "primary" : "secondary"}
      size="sm"
      onClick={handleCopy}
      aria-live="polite"
      className="min-w-[110px]"
    >
      {copied ? "Copied!" : "Copy ShortUrl"}
    </Button>
  );
}
