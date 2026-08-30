/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QrButton } from "./QrButton";

describe("QrButton", () => {
  beforeEach(() => {
    cleanup();
    document.body.innerHTML = "";
    Object.defineProperty(window, "location", {
      value: { origin: "https://example.com" },
      writable: true,
    } as PropertyDescriptor);
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("renders QR button", () => {
    render(<QrButton slug="promo" />);
    expect(screen.getByTestId("qr-button-promo")).toBeInTheDocument();
    expect(screen.getByText("QR")).toBeInTheDocument();
  });

  it("opens dialog with correct shortUrl derived from window.location.origin", () => {
    render(<QrButton slug="Promo" />);
    const btn = screen.getByTestId("qr-button-Promo");
    fireEvent.click(btn);
    // dialog title
    expect(screen.getByText(/QR untuk \/Promo/i)).toBeInTheDocument();
    // shortUrl should be lowercased slug via buildShortUrl
    expect(screen.getByText(/https:\/\/example\.com\/promo/)).toBeInTheDocument();
  });

  it("lowercases slug in shortUrl", () => {
    render(<QrButton slug="MY-SLUG" />);
    fireEvent.click(screen.getByTestId("qr-button-MY-SLUG"));
    expect(screen.getByText(/https:\/\/example\.com\/my-slug/)).toBeInTheDocument();
  });

  it("handles trailing slash origin", () => {
    Object.defineProperty(window, "location", {
      value: { origin: "https://example.com/" },
      writable: true,
    } as PropertyDescriptor);
    render(<QrButton slug="test123" />);
    fireEvent.click(screen.getByTestId("qr-button-test123"));
    expect(screen.getByText(/https:\/\/example\.com\/test123/)).toBeInTheDocument();
    // should not have double slash
    const desc = document.body.textContent ?? "";
    expect(desc).not.toContain("com//test123");
  });
});
