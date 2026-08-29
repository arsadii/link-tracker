/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { CopyButton } from "./CopyButton";

describe("CopyButton hardening – shows Copied! feedback", () => {
  beforeEach(() => {
    cleanup();
    vi.useFakeTimers();
    // mock clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
    Object.defineProperty(window, "location", {
      value: { origin: "http://localhost:3000" },
      writable: true,
    } as PropertyDescriptor);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders Copy ShortUrl initially", () => {
    render(<CopyButton slug="promo" />);
    expect(screen.getByText("Copy ShortUrl")).toBeInTheDocument();
  });

  it("shows Copied! after click and reverts after 2s", async () => {
    render(<CopyButton slug="my-slug" />);
    const btn = screen.getByText("Copy ShortUrl");
    await act(async () => {
      fireEvent.click(btn);
    });
    expect(screen.getByText("Copied!")).toBeInTheDocument();
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining("/my-slug"),
    );

    // after 2s should revert
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Copy ShortUrl")).toBeInTheDocument();
  });

  it("falls back to execCommand when clipboard fails", async () => {
    // make clipboard fail
    (navigator.clipboard.writeText as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("denied"));
    document.execCommand = vi.fn(() => true);
    vi.spyOn(document.body, "appendChild");
    render(<CopyButton slug="fallback" />);
    const btn = screen.getByText("Copy ShortUrl");
    await act(async () => {
      fireEvent.click(btn);
    });
    expect(screen.getByText("Copied!")).toBeInTheDocument();
  });
});
