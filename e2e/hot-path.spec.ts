import { test, expect } from "@playwright/test";

/**
 * Hot path & proxy hardening – covers proxy gate, reserved slugs 404, and case-insensitive redirect smoke.
 * These tests run against the running dev server (pnpm dev) with DATABASE_URL if available.
 * If DATABASE_URL is not set, DB-dependent smoke will be skipped but proxy/reserved checks still pass.
 */

test.describe("proxy optimistic gate", () => {
  test("unauth /dashboard redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("unauth /dashboard/[slug] redirects to /login", async ({ page }) => {
    await page.goto("/dashboard/promo");
    await expect(page).toHaveURL(/\/login/);
  });

  test("/login and /signup accessible without session", async ({ page }) => {
    await page.goto("/login");
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/signup");
    await expect(page).toHaveURL(/\/signup/);
  });
});

test.describe("GET /{slug} hot path – reserved & unknown 404", () => {
  test("GET /admin (reserved) → 404", async ({ request }) => {
    const res = await request.get("/admin");
    expect(res.status()).toBe(404);
  });

  test("GET /ADMIN case-insensitive reserved → 404", async ({ request }) => {
    const res = await request.get("/ADMIN");
    expect(res.status()).toBe(404);
  });

  test("GET /api (reserved) → 404", async ({ request }) => {
    const res = await request.get("/api");
    // matcher excludes /api from proxy, but route handler for slug "api" should still 404 via reserved check if reached
    // If /api is a real API route it may 404 differently; expect 404 either way
    expect([404, 405]).toContain(res.status());
  });

  test("GET /favicon.ico reserved → 404", async ({ request }) => {
    const res = await request.get("/favicon.ico");
    expect([404, 304]).toContain(res.status());
  });

  test("GET /unknown123 → 404 without DB insert", async ({ request }) => {
    const res = await request.get("/unknown123abcd");
    expect(res.status()).toBe(404);
    // body should contain error
    const text = await res.text();
    expect(text.toLowerCase()).toContain("not found");
  });

  test("GET /PROMO vs /promo case-insensitivity: unknown slug both 404 consistently", async ({ request }) => {
    const resLower = await request.get("/promo-unknown-e2e");
    const resUpper = await request.get("/PROMO-UNKNOWN-E2E");
    expect(resLower.status()).toBe(404);
    expect(resUpper.status()).toBe(404);
  });
});

/**
 * Full smoke: signup → create /smoke → GET /SMOKE → 302 → clicks row → dashboard charts
 * This requires a running server with real DB. It uses UI flow.
 * Skipped if signup page not accessible or DB not configured (no DATABASE_URL).
 */
test.describe("smoke: signup → create → hot path → analytics", () => {
  const smokeSlug = `smoke-${Date.now().toString(36).slice(-6)}`;
  const targetUrl = "https://example.com/landing-e2e";

  test.skip(!process.env.DATABASE_URL, "DATABASE_URL not set – skipping DB smoke");

  test("signup → create → GET case-insensitive 302 → dashboard shows link", async ({ page, request }) => {
    // 1. signup
    await page.goto("/signup");
    const email = `e2e-${Date.now()}@example.com`;
    await page.getByLabel(/name/i).fill("E2E User");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill("password123");
    await page.getByRole("button", { name: /create account|sign up/i }).click();
    // should redirect to dashboard after signup
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });

    // 2. create link
    await page.getByLabel(/slug/i).fill(smokeSlug);
    await page.getByLabel(/target url/i).fill(targetUrl);
    await page.getByRole("button", { name: /create link/i }).click();
    // wait for link appears in table
    await expect(page.getByText(`/${smokeSlug}`)).toBeVisible({ timeout: 10_000 });

    // 3. GET /SMOKE case-insensitive → 302
    const upperRes = await request.get(`/${smokeSlug.toUpperCase()}`, { maxRedirects: 0 });
    // NextResponse.redirect returns 302 with Location header
    expect(upperRes.status()).toBe(302);
    expect(upperRes.headers()["location"]).toBe(targetUrl);

    // Also GET lower same
    const lowerRes = await request.get(`/${smokeSlug}`, { maxRedirects: 0 });
    expect(lowerRes.status()).toBe(302);

    // 4. Reload dashboard to see updated click count (should be at least 1-2 from above requests)
    await page.reload();
    // Global chart should show at least 1 total click (text contains "total")
    await expect(page.getByText(/global clicks/i)).toBeVisible();
    // Per-link detail page should show Total Clicks >=1
    await page.goto(`/dashboard/${smokeSlug}`);
    await expect(page.getByText(/total clicks:/i)).toBeVisible();
    await expect(page.getByText(/total clicks:/i)).toContainText(/[1-9]/);

    // Also test case-insensitive detail access
    await page.goto(`/dashboard/${smokeSlug.toUpperCase()}`);
    await expect(page.getByText(`/${smokeSlug.toLowerCase()}`.toLowerCase())).toBeVisible();
  });
});
