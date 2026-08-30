"use client";

import { QRCodeSVG, QRCodeCanvas } from "qrcode.react";
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import {
  getQrDownloadFilename,
  QR_SIZE,
  QR_ECC,
  QR_MARGIN,
  QR_FG,
  QR_BG,
  QR_PREVIEW_SIZE,
} from "@/lib/qr";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  shortUrl: string;
};

export function QrDialog({ open, onOpenChange, slug, shortUrl }: Props) {
  function handleDownloadPng() {
    const canvas = document.querySelector(
      `[data-qr-canvas="${slug}"]`,
    ) as HTMLCanvasElement | null;
    if (!canvas) return;
    const filename = getQrDownloadFilename(slug, "png");
    const trigger = (blob: Blob | null) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    };

    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => trigger(blob), "image/png");
    } else {
      // fallback for jsdom / older browsers
      const dataUrl = canvas.toDataURL("image/png");
      // convert dataUrl to blob-like via fetch would be overkill; create anchor with dataUrl
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  function handleDownloadSvg() {
    const svg = document.querySelector(`[data-qr-svg="${slug}"]`) as SVGSVGElement | null;
    if (!svg) return;
    const cloned = svg.cloneNode(true) as SVGSVGElement;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(cloned);
    if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
      // qrcode.react already adds xmlns, keep as is
    }
    if (!source.startsWith("<?xml")) {
      source = '<?xml version="1.0" encoding="UTF-8"?>\n' + source;
    }
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = getQrDownloadFilename(slug, "svg");
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>QR untuk /{slug}</DialogTitle>
        <DialogDescription className="break-all">
          Scan untuk membuka <span className="font-mono text-foreground">{shortUrl || `/{slug}`}</span>
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col items-center gap-4 py-2">
        <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
          {shortUrl ? (
            <QRCodeSVG
              data-qr-svg={slug}
              value={shortUrl}
              size={QR_PREVIEW_SIZE}
              level={QR_ECC}
              bgColor={QR_BG}
              fgColor={QR_FG}
              marginSize={QR_MARGIN}
              title={`QR for /${slug}`}
            />
          ) : (
            <div
              style={{ width: QR_PREVIEW_SIZE, height: QR_PREVIEW_SIZE }}
              className="flex items-center justify-center bg-background text-xs text-muted"
            >
              No URL
            </div>
          )}
        </div>
        <p className="text-xs text-muted text-center">
          PNG 512×512 • ECC {QR_ECC} • margin {QR_MARGIN} • transparan
        </p>
      </div>

      {/* Hidden canvas for PNG export at full size */}
      <div
        aria-hidden
        style={{ position: "fixed", left: -9999, top: -9999, width: QR_SIZE, height: QR_SIZE, overflow: "hidden", pointerEvents: "none" }}
      >
        {shortUrl ? (
          <QRCodeCanvas
            data-qr-canvas={slug}
            value={shortUrl}
            size={QR_SIZE}
            level={QR_ECC}
            bgColor={QR_BG}
            fgColor={QR_FG}
            marginSize={QR_MARGIN}
          />
        ) : null}
      </div>

      <DialogFooter className="flex-col sm:flex-row gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleDownloadSvg}
          aria-label={`Download QR SVG transparan untuk /${slug}`}
          data-testid={`download-svg-${slug}`}
        >
          Download SVG
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={handleDownloadPng}
          aria-label={`Download QR PNG transparan untuk /${slug}`}
          data-testid={`download-png-${slug}`}
        >
          Download PNG
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
          Tutup
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
