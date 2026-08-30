/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Pagination } from "./Pagination";

describe("Pagination hardening – clamp & Prev/Next disabled at bounds", () => {
  beforeEach(() => cleanup());
  afterEach(() => cleanup());
  it("disables Prev at page 1 (aria-disabled, pointer-events-none)", () => {
    render(<Pagination currentPage={1} totalPages={5} searchParams={{}} />);
    const prev = screen.getByText("Prev").closest("a") as HTMLAnchorElement;
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect(prev.className).toContain("pointer-events-none");
    expect(prev.className).toMatch(/text-muted|text-zinc-400/);
    // href should stay at page 1 (clamped)
    expect(prev.getAttribute("href")).toContain("page=1");
  });

  it("disables Next at last page", () => {
    render(<Pagination currentPage={5} totalPages={5} searchParams={{}} />);
    const next = screen.getByText("Next").closest("a") as HTMLAnchorElement;
    expect(next.getAttribute("aria-disabled")).toBe("true");
    expect(next.className).toContain("pointer-events-none");
    expect(next.getAttribute("href")).toContain("page=5");
  });

  it("enables both Prev and Next in middle page", () => {
    render(<Pagination currentPage={3} totalPages={5} searchParams={{}} />);
    const prev = screen.getByText("Prev").closest("a") as HTMLAnchorElement;
    const next = screen.getByText("Next").closest("a") as HTMLAnchorElement;
    expect(prev.getAttribute("aria-disabled")).not.toBe("true");
    expect(next.getAttribute("aria-disabled")).not.toBe("true");
    expect(prev.className).not.toContain("pointer-events-none");
    expect(next.className).not.toContain("pointer-events-none");
    expect(prev.getAttribute("href")).toContain("page=2");
    expect(next.getAttribute("href")).toContain("page=4");
  });

  it("preserves searchParams while changing page", () => {
    render(<Pagination currentPage={2} totalPages={5} searchParams={{ days: "30", q: "test" } as Record<string, string | undefined>} />);
    const link = screen.getByText("3").closest("a") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toContain("days=30");
    expect(link.getAttribute("href")).toContain("page=3");
  });

  it("handles single page (totalPages=1) both Prev and Next disabled", () => {
    render(<Pagination currentPage={1} totalPages={1} searchParams={{}} />);
    const prev = screen.getByText("Prev").closest("a") as HTMLAnchorElement;
    const next = screen.getByText("Next").closest("a") as HTMLAnchorElement;
    expect(prev.getAttribute("aria-disabled")).toBe("true");
    expect(next.getAttribute("aria-disabled")).toBe("true");
  });

  it("highlights current page with aria-current", () => {
    render(<Pagination currentPage={2} totalPages={3} searchParams={{}} />);
    const current = screen.getByText("2").closest("a") as HTMLAnchorElement;
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(current.className).toMatch(/bg-zinc-900|bg-accent/);
  });

  it("clamps displayed pagination window to 7 pages when totalPages > 7", () => {
    render(<Pagination currentPage={5} totalPages={10} searchParams={{}} />);
    // Should show window of 7 + ellipsis + last page
    const links = screen.getAllByRole("link");
    // At least 7 window pages + prev/next + last page
    expect(links.length).toBeGreaterThanOrEqual(9);
  });
});
