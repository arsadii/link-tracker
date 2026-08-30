import { normalizeSlug } from "./slug";

/**
 * QR constants — central seam for v2 size/color/logo iteration.
 * Values per ADR 0008 Q4: 512 M 4 black-on-transparent.
 * Spike: `qrcode.react@4.2.0` (114k) chosen over `qrcode@1.5.4` (135k) for React 19
 * and transparent bgColor support; `qr-code-styling` rejected (~50kB+ extra, logo not needed v1).
 */
export const QR_SIZE = 512;
export const QR_ECC = "M" as const;
export const QR_MARGIN = 4;
export const QR_FG = "#000000";
export const QR_BG = "transparent";

/** Preview size in dialog (smaller than export). */
export const QR_PREVIEW_SIZE = 256;

export type QrFormat = "png" | "svg";

export function buildShortUrl(origin: string, slug: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, "");
  const normalizedSlug = normalizeSlug(slug);
  return `${cleanOrigin}/${normalizedSlug}`;
}

export function getQrDownloadFilename(slug: string, format: QrFormat): string {
  const normalizedSlug = normalizeSlug(slug);
  return `${normalizedSlug}-qr.${format}`;
}
