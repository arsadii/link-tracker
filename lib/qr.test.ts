import { describe, it, expect } from "vitest";
import {
  buildShortUrl,
  getQrDownloadFilename,
  QR_SIZE,
  QR_ECC,
  QR_MARGIN,
  QR_FG,
  QR_BG,
  QR_PREVIEW_SIZE,
} from "./qr";

describe("qr helpers", () => {
  it("buildShortUrl joins origin and slug", () => {
    expect(buildShortUrl("https://example.com", "promo")).toBe("https://example.com/promo");
  });

  it("buildShortUrl trims trailing slash on origin", () => {
    expect(buildShortUrl("https://example.com/", "promo")).toBe("https://example.com/promo");
    expect(buildShortUrl("https://example.com///", "promo")).toBe("https://example.com/promo");
    expect(buildShortUrl("https://example.com  ", "promo")).toBe("https://example.com/promo");
  });

  it("buildShortUrl trims and lowercases slug", () => {
    expect(buildShortUrl("https://example.com", "PROMO")).toBe("https://example.com/promo");
    expect(buildShortUrl("https://example.com", "  Promo-123  ")).toBe("https://example.com/promo-123");
  });

  it("buildShortUrl handles origin with path trailing slash", () => {
    expect(buildShortUrl("https://example.com/", "  My-Slug ")).toBe("https://example.com/my-slug");
  });

  it("getQrDownloadFilename lowercases slug and appends format", () => {
    expect(getQrDownloadFilename("promo", "png")).toBe("promo-qr.png");
    expect(getQrDownloadFilename("PROMO", "svg")).toBe("promo-qr.svg");
    expect(getQrDownloadFilename("  My-Slug ", "png")).toBe("my-slug-qr.png");
  });

  it("getQrDownloadFilename works for reserved slugs (no block)", () => {
    // filename is derived, not validated — QrCode is for owned Links already
    expect(getQrDownloadFilename("admin", "png")).toBe("admin-qr.png");
    expect(getQrDownloadFilename("api", "svg")).toBe("api-qr.svg");
  });

  it("exports correct QR constants per ADR 0008 Q4", () => {
    expect(QR_SIZE).toBe(512);
    expect(QR_ECC).toBe("M");
    expect(QR_MARGIN).toBe(4);
    expect(QR_FG).toBe("#000000");
    expect(QR_BG).toBe("transparent");
    expect(QR_PREVIEW_SIZE).toBe(256);
  });
});
