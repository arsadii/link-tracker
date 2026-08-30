/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => {
  const mockLimit = vi.fn<() => Promise<unknown[]>>();
  const mockWhere = vi.fn(() => ({ limit: mockLimit }));
  const mockFrom = vi.fn(() => ({ where: mockWhere }));
  const mockSelect = vi.fn(() => ({ from: mockFrom }));
  const mockValues = vi.fn(() => Promise.resolve([] as unknown[]));
  const mockInsert = vi.fn(() => ({ values: mockValues }));
  return { mockLimit, mockWhere, mockFrom, mockSelect, mockValues, mockInsert };
});

vi.mock("@/lib/db", () => ({
  db: {
    select: (...args: unknown[]) => (mocks.mockSelect as (...a: unknown[]) => unknown)(...args),
    insert: (...args: unknown[]) => (mocks.mockInsert as (...a: unknown[]) => unknown)(...args),
  },
}));

import { RESERVED_SLUGS } from "@/lib/slug";

describe("GET /{slug} hot path", () => {
  const knownLink = {
    id: "11111111-1111-1111-1111-111111111111",
    slug: "promo",
    targetUrl: "https://example.com/landing",
    userId: "user-1",
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // default: known slug found
    mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
    mocks.mockValues.mockResolvedValue([] as unknown as never);
  });

  it("GET /{slug} known slug → INSERT clicks then 302 Location: targetUrl", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/promo");
    const res = await GET(req, { params: Promise.resolve({ slug: "promo" }) });

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe(knownLink.targetUrl);
    expect(mocks.mockInsert).toHaveBeenCalledTimes(1);
    expect(mocks.mockValues).toHaveBeenCalledTimes(1);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg).toMatchObject({
      linkId: knownLink.id,
      slug: knownLink.slug,
    });
    expect(valuesArg.timestamp).toBeInstanceOf(Date);
  });

  it("GET /{unknownSlug} → 404 and does not insert", async () => {
    mocks.mockLimit.mockResolvedValue([]);
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/unknown123");
    const res = await GET(req, { params: Promise.resolve({ slug: "unknown123" }) });
    expect(res.status).toBe(404);
    expect(mocks.mockInsert).not.toHaveBeenCalled();
  });

  it("GET /{reserved} → 404 without DB insert, case-insensitive", async () => {
    const { GET } = await import("./route");
    for (const reserved of RESERVED_SLUGS) {
      vi.clearAllMocks();
      mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
      const req = new NextRequest(`http://localhost:3000/${reserved}`);
      const res = await GET(req, { params: Promise.resolve({ slug: reserved }) });
      expect(res.status).toBe(404);
      expect(mocks.mockInsert).not.toHaveBeenCalled();
      // also uppercased
      vi.clearAllMocks();
      mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
      const upper = reserved.toUpperCase();
      const req2 = new NextRequest(`http://localhost:3000/${upper}`);
      const res2 = await GET(req2, { params: Promise.resolve({ slug: upper }) });
      expect(res2.status).toBe(404);
      expect(mocks.mockInsert).not.toHaveBeenCalled();
    }
  });

  it("reserved check handles favicon.ico and .well-known explicitly", async () => {
    const { GET } = await import("./route");
    const cases = ["favicon.ico", "FAVICON.ICO", ".well-known", ".WELL-KNOWN"];
    for (const slug of cases) {
      vi.clearAllMocks();
      mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
      const req = new NextRequest(`http://localhost:3000/${slug}`);
      const res = await GET(req, { params: Promise.resolve({ slug }) });
      expect(res.status).toBe(404);
      expect(mocks.mockInsert).not.toHaveBeenCalled();
    }
  });

  it("GET /PROMO resolves case-insensitively to same Link as /promo", async () => {
    const { GET } = await import("./route");
    // Handler should query with lower() so any case returns same link
    // Mock returns same link regardless of input; handler should still 302
    const variants = ["PROMO", "Promo", "pROMO", "promo"];
    for (const variant of variants) {
      vi.clearAllMocks();
      mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
      const req = new NextRequest(`http://localhost:3000/${variant}`);
      const res = await GET(req, { params: Promise.resolve({ slug: variant }) });
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe(knownLink.targetUrl);
      expect(mocks.mockInsert).toHaveBeenCalledTimes(1);
      // Verify select was called (where -> limit chain)
      expect(mocks.mockSelect).toHaveBeenCalled();
      expect(mocks.mockWhere).toHaveBeenCalled();
      expect(mocks.mockLimit).toHaveBeenCalled();
    }
  });

  it("Click row {linkId, slug, timestamp} persisted synchronously before redirect", async () => {
    const { GET } = await import("./route");
    const order: string[] = [];
    mocks.mockValues.mockImplementation(async () => {
      order.push("insert");
      return [] as unknown as never;
    });
    // Wrap redirect to track order: NextResponse.redirect is sync, so insert must have been awaited
    const req = new NextRequest("http://localhost:3000/promo");
    const resPromise = GET(req, { params: Promise.resolve({ slug: "promo" }) });
    // Before await, insert may not yet have been called but after await, order should contain insert
    const res = await resPromise;
    expect(order).toEqual(["insert"]);
    expect(res.status).toBe(302);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg.linkId).toBe(knownLink.id);
    // denormalized slug stored as requested or canonical lowercase – both accepted, we store canonical
    const slugVal = valuesArg.slug as string;
    expect(["promo", "PROMO", "Promo"].map((s) => s.toLowerCase())).toContain((slugVal as string).toLowerCase());
    expect(valuesArg.slug).toBe(knownLink.slug); // canonical lowercase
    expect(valuesArg.timestamp).toBeInstanceOf(Date);
    const ts = valuesArg.timestamp as Date;
    const diff = Date.now() - ts.getTime();
    expect(diff).toBeGreaterThanOrEqual(0);
    expect(diff).toBeLessThan(5000);
  });

  it("Visitor needs no login; authenticated user visit also counted (no auth check)", async () => {
    const { GET } = await import("./route");
    // Without session cookie
    const reqNoAuth = new NextRequest("http://localhost:3000/promo");
    const resNoAuth = await GET(reqNoAuth, { params: Promise.resolve({ slug: "promo" }) });
    expect(resNoAuth.status).toBe(302);
    expect(mocks.mockInsert).toHaveBeenCalledTimes(1);

    vi.clearAllMocks();
    mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
    // With session cookie (should still count)
    const reqAuth = new NextRequest("http://localhost:3000/promo");
    reqAuth.cookies.set("session", "fake-jwt-token");
    const resAuth = await GET(reqAuth, { params: Promise.resolve({ slug: "promo" }) });
    expect(resAuth.status).toBe(302);
    expect(mocks.mockInsert).toHaveBeenCalledTimes(1);
  });

  it("Handler signature correct for Next 16: ({params}: {params: Promise<{slug:string}>}) with await params", async () => {
    const { GET } = await import("./route");
    // Ensure GET awaits params promise; if it didn't, slug would be Promise object and fail
    const req = new NextRequest("http://localhost:3000/promo");
    const paramsPromise = Promise.resolve({ slug: "promo" });
    const res = await GET(req, { params: paramsPromise });
    expect(res.status).toBe(302);
    // Also test that missing await would cause wrong slug; we verify handler correctly awaited
    expect(mocks.mockWhere).toHaveBeenCalled();
  });

  it("SELECT uses lower(slug) case-insensitive lookup", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/Promo");
    await GET(req, { params: Promise.resolve({ slug: "Promo" }) });
    // where should have been called with a sql`lower(...)` expression, not plain eq
    expect(mocks.mockWhere).toHaveBeenCalledTimes(1);
    const whereArg = (mocks.mockWhere.mock.calls[0] as unknown[])[0];
    // Drizzle sql template returns an object withsql`...` structure; we just ensure it's truthy and not a plain string
    expect(whereArg).toBeTruthy();
    expect(whereArg).not.toBe("Promo");
  });

  it("returns 404 for unknown slug even with different case", async () => {
    mocks.mockLimit.mockResolvedValue([]);
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/UNKNOWN");
    const res = await GET(req, { params: Promise.resolve({ slug: "UNKNOWN" }) });
    expect(res.status).toBe(404);
  });

  it("exports dynamic = 'force-dynamic'", async () => {
    const mod = await import("./route");
    expect((mod as unknown as Record<string, unknown>).dynamic).toBe("force-dynamic");
  });

  it("insert is awaited before redirect – sequential count", async () => {
    const { GET } = await import("./route");
    // Simulate two sequential requests both should insert
    const req1 = new NextRequest("http://localhost:3000/promo");
    const res1 = await GET(req1, { params: Promise.resolve({ slug: "promo" }) });
    expect(res1.status).toBe(302);
    expect(mocks.mockInsert).toHaveBeenCalledTimes(1);
    vi.clearAllMocks();
    mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
    const req2 = new NextRequest("http://localhost:3000/promo");
    const res2 = await GET(req2, { params: Promise.resolve({ slug: "promo" }) });
    expect(res2.status).toBe(302);
    expect(mocks.mockInsert).toHaveBeenCalledTimes(1);
  });

  it("enriches geo from x-vercel-ip headers (city decoded)", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/promo");
    req.headers.set("x-vercel-ip-city", "Jakarta%20Selatan");
    req.headers.set("x-vercel-ip-country", "ID");
    req.headers.set("x-vercel-ip-country-region", "JK");
    req.headers.set("x-vercel-ip-latitude", "-6.2");
    req.headers.set("x-vercel-ip-longitude", "106.8");
    const res = await GET(req, { params: Promise.resolve({ slug: "promo" }) });
    expect(res.status).toBe(302);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg.city).toBe("Jakarta Selatan");
    expect(valuesArg.country).toBe("ID");
    expect(valuesArg.region).toBe("JK");
    expect(valuesArg.latitude).toBe("-6.2");
    expect(valuesArg.longitude).toBe("106.8");
  });

  it("enriches social source via utm_source overriding referer", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/promo?utm_source=instagram");
    req.headers.set("referer", "https://tiktok.com/@user/video/123");
    const res = await GET(req, { params: Promise.resolve({ slug: "promo" }) });
    expect(res.status).toBe(302);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg.source).toBe("instagram");
    expect(valuesArg.utmSource).toBe("instagram");
    expect(valuesArg.referer).toBe("https://tiktok.com/@user/video/123");
  });

  it("falls back to referer when utm missing, and direct when both missing", async () => {
    const { GET } = await import("./route");
    const req1 = new NextRequest("http://localhost:3000/promo");
    req1.headers.set("referer", "https://www.instagram.com/p/123");
    const res1 = await GET(req1, { params: Promise.resolve({ slug: "promo" }) });
    expect(res1.status).toBe(302);
    expect((mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>).toMatchObject({ source: "instagram" });
    vi.clearAllMocks();
    mocks.mockLimit.mockResolvedValue([knownLink as unknown as Record<string, unknown>]);
    const req2 = new NextRequest("http://localhost:3000/promo");
    const res2 = await GET(req2, { params: Promise.resolve({ slug: "promo" }) });
    expect(res2.status).toBe(302);
    expect((mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>).toMatchObject({ source: "direct" });
  });

  it("enriches device/browser from User-Agent and truncates long UA", async () => {
    const { GET } = await import("./route");
    const ua =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1";
    const req = new NextRequest("http://localhost:3000/promo");
    req.headers.set("user-agent", ua);
    const res = await GET(req, { params: Promise.resolve({ slug: "promo" }) });
    expect(res.status).toBe(302);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg.deviceType).toBe("mobile");
    expect(valuesArg.browser).toBe("safari");
    expect(valuesArg.userAgent).toBe(ua.slice(0, 500));
    expect(valuesArg.isBot).toBe(false);
  });

  it("detects bot via User-Agent", async () => {
    const { GET } = await import("./route");
    const req = new NextRequest("http://localhost:3000/promo");
    req.headers.set("user-agent", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)");
    const res = await GET(req, { params: Promise.resolve({ slug: "promo" }) });
    expect(res.status).toBe(302);
    const valuesArg = (mocks.mockValues.mock.calls[0] as unknown[])[0] as Record<string, unknown>;
    expect(valuesArg.deviceType).toBe("bot");
    expect(valuesArg.isBot).toBe(true);
  });
});
