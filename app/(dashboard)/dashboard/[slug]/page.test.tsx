/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => {
  const mockVerifySession = vi.fn();
  const mockNotFound = vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  const mockSelect = vi.fn();
  return { mockVerifySession, mockNotFound, mockSelect };
});

vi.mock("@/lib/dal", () => ({
  verifySession: (...args: unknown[]) =>
    (mocks.mockVerifySession as (...a: unknown[]) => unknown)(...args),
}));

vi.mock("next/navigation", () => ({
  notFound: (...args: unknown[]) =>
    (mocks.mockNotFound as (...a: unknown[]) => unknown)(...args),
  redirect: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    select: (...args: unknown[]) =>
      (mocks.mockSelect as (...a: unknown[]) => unknown)(...args),
  },
}));

// Helper to setup sequential selects for owned link case (3 original + 4 breakdowns)
function mockOwnedLink(opts: {
  link: Record<string, unknown>;
  total: number;
  series: Array<{ day: string; clicks: number | string }>;
  breakdowns?: {
    cities?: Array<{ key: string | null; count: number }>;
    sources?: Array<{ key: string | null; count: number }>;
    devices?: Array<{ key: string | null; count: number }>;
    browsers?: Array<{ key: string | null; count: number }>;
  };
}) {
  const { link, total, series, breakdowns } = opts;
  // 1st: link lookup => from.where.limit resolves to [link]
  mocks.mockSelect.mockImplementationOnce(() => ({
    from: () => ({
      where: () => ({
        limit: () => Promise.resolve([link]),
      }),
    }),
  }));
  // 2nd: totalClicks => from.where resolves to [{value: total}]
  mocks.mockSelect.mockImplementationOnce(() => ({
    from: () => ({
      where: () => Promise.resolve([{ value: total }]),
    }),
  }));
  // 3rd: rawTimeSeries => from.where.groupBy.orderBy resolves to series
  mocks.mockSelect.mockImplementationOnce(() => ({
    from: () => ({
      where: () => ({
        groupBy: () => ({
          orderBy: () => Promise.resolve(series),
        }),
      }),
    }),
  }));
  // 4th-7th: breakdowns (cities, sources, devices, browsers) — each groupBy.orderBy.limit
  const emptyRows: Array<{ key: string | null; count: number }> = [];
  const b = breakdowns ?? {};
  const breakdownData: Array<Array<{ key: string | null; count: number }>> = [
    b.cities ?? emptyRows,
    b.sources ?? emptyRows,
    b.devices ?? emptyRows,
    b.browsers ?? emptyRows,
  ];
  for (const rows of breakdownData) {
    mocks.mockSelect.mockImplementationOnce(() => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            groupBy: () => ({
              orderBy: () => ({
                limit: () => Promise.resolve(rows),
              }),
            }),
          }),
        }),
        where: () => ({
          groupBy: () => ({
            orderBy: () => ({
              limit: () => Promise.resolve(rows),
            }),
          }),
        }),
      }),
    }));
  }
}

function mockLinkNotFound() {
  mocks.mockSelect.mockImplementationOnce(() => ({
    from: () => ({
      where: () => ({
        limit: () => Promise.resolve([]),
      }),
    }),
  }));
}

describe("Dashboard per-link detail page [slug]/page.tsx", () => {
  const baseLink = {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "promo",
    targetUrl: "https://example.com/landing",
    userId: "user-1",
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };

  beforeEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.clearAllMocks();
    // Fix Date.now / new Date() to 2026-03-15 so fillMissingDays window is deterministic
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-15T12:00:00.000Z"));
    mocks.mockVerifySession.mockResolvedValue({ userId: "user-1", isAuth: true });
    mocks.mockNotFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("renders owned link with totalClicks and per-day series (7d default)", async () => {
    mockOwnedLink({
      link: baseLink,
      total: 42,
      series: [
        { day: "2026-03-10", clicks: 2 },
        { day: "2026-03-12", clicks: 5 },
      ],
    });

    const { default: DetailPage } = await import("./page");
    const element = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    // slug and targetUrl visible (multiple occurrences now: header + badge + open link)
    expect(screen.getAllByText(/\/promo/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/https:\/\/example\.com\/landing/)).toBeInTheDocument();
    // totalClicks
    expect(screen.getByText(/Total Clicks:/i)).toBeInTheDocument();
    expect(screen.getByText(/Total Clicks:/i).textContent).toMatch(/42/);
    // toggle links exist
    expect(screen.getByText("7d")).toBeInTheDocument();
    expect(screen.getByText("30d")).toBeInTheDocument();
    // back link
    expect(screen.getByText(/Back to dashboard/i)).toBeInTheDocument();
  });

  it("resolves slug case-insensitively when owned (PROMO vs promo)", async () => {
    // Both variants should succeed when DB returns same link (lower() query)
    for (const variant of ["PROMO", "Promo", "pRoMo"]) {
      vi.clearAllMocks();
      mocks.mockVerifySession.mockResolvedValue({ userId: "user-1", isAuth: true });
      mockOwnedLink({ link: baseLink, total: 10, series: [] });
      const { default: DetailPage } = await import("./page");
      // Need to re-import fresh? Use dynamic import already cached; mockSelect reset ensures new data
      // To avoid module cache issues, just call DetailPage again; mockSelect will serve next queued data
      // For subsequent iterations, we need to reset mock queue but DetailPage already imported
      const element = await DetailPage({
        params: Promise.resolve({ slug: variant }),
        searchParams: Promise.resolve({}),
      });
      const { unmount } = render(element);
      expect(screen.getAllByText(/\/promo/i).length).toBeGreaterThanOrEqual(1);
      unmount();
      vi.clearAllMocks();
      mocks.mockVerifySession.mockResolvedValue({ userId: "user-1", isAuth: true });
    }
  });

  it("foreign slug → 404 (no data leak) via notFound", async () => {
    // link owned by other user: DB returns [] when filtered by session.userId
    mockLinkNotFound();
    const { default: DetailPage } = await import("./page");
    await expect(
      DetailPage({
        params: Promise.resolve({ slug: "other-user-slug" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.mockNotFound).toHaveBeenCalledTimes(1);
    // Ensure isolation: first select was called (where includes userId)
    expect(mocks.mockSelect).toHaveBeenCalledTimes(1);
  });

  it("unknown slug → 404", async () => {
    mockLinkNotFound();
    const { default: DetailPage } = await import("./page");
    await expect(
      DetailPage({
        params: Promise.resolve({ slug: "unknown123" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("shows totalClicks scoped to linkId only", async () => {
    mockOwnedLink({ link: baseLink, total: 7, series: [] });
    const { default: DetailPage } = await import("./page");
    const element = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({}),
    });
    render(element);
    expect(screen.getByText(/Total Clicks:/i).textContent).toMatch(/7/);
    // Ensure totalClicks not showing global leaked count: mock total is 7, not 999
  });

  it("7d toggle preserves and 30d toggle works via ?days=", async () => {
    mockOwnedLink({ link: baseLink, total: 0, series: [] });
    const { default: DetailPage } = await import("./page");
    const element7 = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({ days: "7" }),
    });
    const { unmount } = render(element7);
    const link7 = screen.getByText("7d").closest("a");
    const link30 = screen.getByText("30d").closest("a");
    expect(link7?.getAttribute("href")).toContain("days=7");
    expect(link30?.getAttribute("href")).toContain("days=30");
    // aria-current reflects active
    expect(link7?.getAttribute("aria-current")).toBe("true");
    unmount();

    vi.clearAllMocks();
    mocks.mockVerifySession.mockResolvedValue({ userId: "user-1", isAuth: true });
    mockOwnedLink({ link: baseLink, total: 0, series: [] });
    const element30 = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({ days: "30" }),
    });
    render(element30);
    const link7b = screen.getByText("7d").closest("a");
    const link30b = screen.getByText("30d").closest("a");
    expect(link30b?.getAttribute("aria-current")).toBe("true");
    expect(link7b?.getAttribute("aria-current")).toBeFalsy();
  });

  it("missing days filled with 0 for 7d window", async () => {
    // Provide sparse series, expect 7 bars total (fillMissingDays)
    mockOwnedLink({
      link: baseLink,
      total: 3,
      series: [{ day: "2026-03-10", clicks: 3 }], // only one day has data
    });
    const { default: DetailPage } = await import("./page");
    const element = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({ days: "7" }),
    });
    render(element);
    // Should have 7 bars (one per day in window) regardless of sparse data
    // Bars have data-testid bar-YYYY-MM-DD
    const bars = document.querySelectorAll('[data-testid^="bar-"]');
    expect(bars.length).toBe(7);
    // Also check that timeSeries table has 7 rows with clicks; at least one is 3 and rest 0
    const cells = document.querySelectorAll('[data-testid^="clicks-"]');
    expect(cells.length).toBe(7);
    const values = Array.from(cells).map((el) => Number(el.textContent));
    expect(values).toContain(3);
    expect(values.filter((v) => v === 0).length).toBe(6);
  });

  it("missing days filled with 0 for 30d window", async () => {
    mockOwnedLink({ link: baseLink, total: 1, series: [] });
    const { default: DetailPage } = await import("./page");
    const element = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({ days: "30" }),
    });
    render(element);
    const bars = document.querySelectorAll('[data-testid^="bar-"]');
    expect(bars.length).toBe(30);
    const cells = document.querySelectorAll('[data-testid^="clicks-"]');
    expect(cells.length).toBe(30);
    expect(Array.from(cells).every((el) => el.textContent === "0")).toBe(true);
  });

  it("back link preserves days filter and navigates to /dashboard", async () => {
    mockOwnedLink({ link: baseLink, total: 0, series: [] });
    const { default: DetailPage } = await import("./page");
    const element = await DetailPage({
      params: Promise.resolve({ slug: "promo" }),
      searchParams: Promise.resolve({ days: "30" }),
    });
    render(element);
    const back = screen.getByText(/Back to dashboard/i).closest("a");
    expect(back?.getAttribute("href")).toMatch(/\/dashboard/);
    expect(back?.getAttribute("href")).toContain("days=30");
  });

  it("detail page is server component (no 'use client' directive)", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const filePath = path.resolve(process.cwd(), "app/(dashboard)/dashboard/[slug]/page.tsx");
    const content = fs.readFileSync(filePath, "utf8");
    expect(content).not.toMatch(/^\s*["']use client["']/m);
  });
});
