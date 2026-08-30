/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { QrDialog } from "./QrDialog";

describe("QrDialog — PNG/SVG transparent", () => {
  const slug = "promo";
  const shortUrl = "https://example.com/promo";

  beforeEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    // Mock URL.createObjectURL
    global.URL.createObjectURL = vi.fn(() => "blob:mock-url");
    global.URL.revokeObjectURL = vi.fn();
    // Mock XMLSerializer is available in jsdom
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("renders preview SVG with transparent bg (no white rect)", () => {
    render(<QrDialog open={true} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    const svg = document.querySelector(`[data-qr-svg="${slug}"]`) as SVGSVGElement | null;
    expect(svg).not.toBeNull();
    const html = svg?.outerHTML ?? "";
    // Should not contain white background rect fill
    expect(html.toLowerCase()).not.toContain('fill="#ffffff"');
    expect(html.toLowerCase()).not.toContain('fill="#fff"');
    // svg should contain path for QR (ensures value encoded)
    expect(html.toLowerCase()).toContain("<path");
    // title
    expect(svg?.getAttribute("title") || html).toContain(slug);
  });

  it("hidden canvas exists for PNG export with transparent bg", () => {
    render(<QrDialog open={true} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    const canvas = document.querySelector(`[data-qr-canvas="${slug}"]`) as HTMLCanvasElement | null;
    expect(canvas).not.toBeNull();
    expect(canvas?.tagName.toLowerCase()).toBe("canvas");
    // width/height via QR_SIZE=512
    expect(canvas?.width).toBe(512);
    expect(canvas?.height).toBe(512);
  });

  it("Download SVG triggers blob download with correct filename and transparent content", () => {
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const origClick = HTMLAnchorElement.prototype.click;
    const clickSpy = vi.fn();
    HTMLAnchorElement.prototype.click = clickSpy as unknown as typeof origClick;

    render(<QrDialog open={true} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    const btn = screen.getByTestId(`download-svg-${slug}`);
    fireEvent.click(btn);

    expect(global.URL.createObjectURL).toHaveBeenCalled();
    const blobArg = (global.URL.createObjectURL as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as Blob;
    expect(blobArg).toBeInstanceOf(Blob);
    expect(blobArg.type).toContain("image/svg+xml");
    // check that anchor download is correct
    const anchorCalls = appendSpy.mock.calls.filter(([el]) => (el as HTMLElement).tagName?.toLowerCase() === "a");
    const lastAnchor = anchorCalls[anchorCalls.length - 1]?.[0] as HTMLAnchorElement | undefined;
    expect(lastAnchor?.download).toBe("promo-qr.svg");
    expect(clickSpy).toHaveBeenCalled();

    HTMLAnchorElement.prototype.click = origClick;
    appendSpy.mockRestore();
  });

  it("Download PNG triggers canvas toBlob with image/png and correct filename", async () => {
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const origClick = HTMLAnchorElement.prototype.click;
    const clickSpy = vi.fn();
    HTMLAnchorElement.prototype.click = clickSpy as unknown as typeof origClick;

    render(<QrDialog open={true} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    const canvas = document.querySelector(`[data-qr-canvas="${slug}"]`) as HTMLCanvasElement;
    // mock toBlob
    const blob = new Blob(["fake"], { type: "image/png" });
    canvas.toBlob = vi.fn((cb: (b: Blob | null) => void) => {
      cb(blob);
    }) as unknown as typeof canvas.toBlob;

    const btn = screen.getByTestId(`download-png-${slug}`);
    fireEvent.click(btn);

    expect(canvas.toBlob).toHaveBeenCalled();
    expect((canvas.toBlob as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1]).toBe("image/png");
    // toBlob callback should have called createObjectURL with png blob
    expect(global.URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalled();

    HTMLAnchorElement.prototype.click = origClick;
    appendSpy.mockRestore();
  });

  it("has a11y labels for download buttons", () => {
    render(<QrDialog open={true} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    expect(screen.getByLabelText(`Download QR PNG transparan untuk /${slug}`)).toBeInTheDocument();
    expect(screen.getByLabelText(`Download QR SVG transparan untuk /${slug}`)).toBeInTheDocument();
  });

  it("does not render when closed", () => {
    render(<QrDialog open={false} onOpenChange={vi.fn()} slug={slug} shortUrl={shortUrl} />);
    expect(document.querySelector(`[data-qr-svg="${slug}"]`)).toBeNull();
    expect(document.querySelector(`[data-qr-canvas="${slug}"]`)).toBeNull();
  });
});
