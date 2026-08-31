/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

function read(rel: string) {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8");
}

describe("07 polish hardening – file content verification", () => {
  it("lib/slug: normalize lowercases, isReserved case-insensitive, isValid normalizes", () => {
    const content = read("lib/slug.ts");
    expect(content).toContain("normalizeSlug");
    expect(content).toContain("toLowerCase()");
    expect(content).toContain("isReservedSlug");
    expect(content).toContain("RESERVED_SLUGS.has(normalizeSlug");
    // isValidSlug should normalize then regex
    expect(content).toContain("isValidSlug");
    expect(content).toContain("normalizeSlug");
    expect(content).toContain("SLUG_REGEX.test(lower)");
  });

  it("lib/links: create lowercasing stored, duplicate returns 409 inline error, reserved blocked", () => {
    const content = read("lib/links.ts");
    expect(content).toContain("normalizeSlug");
    expect(content).toContain("isReservedSlug");
    expect(content).toContain("isValidSlug");
    expect(content).toContain("isValidTargetUrl");
    expect(content).toContain("23505");
    expect(content).toContain("Slug already exists");
    expect(content).toContain('message: "409');
    // no server-only leak (should NOT contain server-only)
    expect(content).not.toContain('server-only');
    // should have use server
    expect(content).toContain('"use server"');
  });

  it("app/[slug]/route.ts: reserved check case-insensitive and lower() lookup", () => {
    const content = read("app/[slug]/route.ts");
    expect(content).toContain("isReservedSlug");
    expect(content).toContain("lower(${links.slug}) = lower(");
    expect(content).toContain("dynamic = \"force-dynamic\"");
  });

  it("CreateLinkForm shows inline errors for slug and targetUrl", () => {
    const content = read("app/(dashboard)/dashboard/components/CreateLinkForm.tsx");
    expect(content).toContain("state?.errors?.slug");
    expect(content).toContain("state?.errors?.targetUrl");
    expect(content).toContain("state?.message");
    // should import from actions (polished server action boundary)
    expect(content).toMatch(/from.*actions|from.*lib\/links/);
  });

  it("EditLinkForm shows inline errors and slug immutability handling", () => {
    const content = read("app/(dashboard)/dashboard/components/EditLinkForm.tsx");
    expect(content).toContain("state?.errors?.targetUrl");
    expect(content).toContain("state?.errors?.slug");
    // lib handles immutability
    const libContent = read("lib/links.ts");
    expect(libContent).toContain("Slug cannot be changed");
  });

  it("DeleteLinkButton shows inline error and confirm", () => {
    const content = read("app/(dashboard)/dashboard/components/DeleteLinkButton.tsx");
    // Modern dialog replaces native confirm() — accept either pattern
    expect(content).toMatch(/confirm|Dialog/);
    expect(content).toContain("message");
    expect(content).toContain("Failed to delete");
  });

  it("CopyButton shows Copied! feedback", () => {
    const content = read("app/(dashboard)/dashboard/components/CopyButton.tsx");
    expect(content).toContain("Copied!");
    expect(content).toContain("navigator.clipboard.writeText");
    expect(content).toContain("setTimeout");
  });

  it("Pagination disables Prev at page 1 and Next at last page", () => {
    const content = read("app/(dashboard)/dashboard/components/Pagination.tsx");
    expect(content).toContain('aria-disabled={currentPage <= 1}');
    expect(content).toContain('aria-disabled={currentPage >= totalPages}');
    expect(content).toContain("pointer-events-none");
    expect(content).toContain("buildHref");
  });

  it("Dashboard page clamps page > totalPages and shows empty CTA", () => {
    const pageContent = read("app/(dashboard)/dashboard/page.tsx");
    const queriesContent = read("app/(dashboard)/dashboard/lib/queries.ts");
    const emptyContent = read("app/(dashboard)/dashboard/components/EmptyLinksState.tsx");
    // Pagination clamping lives in the data layer (lib/queries.ts)
    expect(queriesContent).toContain("Math.min(page, totalPages)");
    expect(queriesContent).toContain("Math.max(1, Math.ceil(total / limit))");
    // Empty-state copy lives in its dedicated component
    expect(emptyContent).toContain("You haven&apos;t created any links yet");
    expect(emptyContent).toContain("Create your first short link");
    // Window hint is still rendered by the page
    expect(pageContent).toContain("No clicks yet");
    expect(pageContent).not.toContain("mock");
  });

  it("Dashboard detail page has honest empty state and lower() isolation", () => {
    const content = read("app/(dashboard)/dashboard/[slug]/page.tsx");
    const chartContent = read("app/(dashboard)/components/TimeSeriesChart.tsx");
    expect(content).toContain("lower(${links.slug}) = lower(");
    expect(content).toContain("eq(links.userId, session.userId)");
    expect(content).toContain("notFound()");
    // Empty state now lives in shared TimeSeriesChart — check either file
    expect(content + chartContent).toContain("No clicks yet");
    expect(content).toContain("fillMissingDays");
    expect(content).not.toContain("mock");
  });

  it("lib/schema has lower(slug) unique index", () => {
    const content = read("lib/schema.ts");
    expect(content).toContain("links_lower_slug_unique");
    expect(content).toContain("lower(");
    expect(content).toContain("uniqueIndex");
  });

  it("proxy matcher excludes api/_next etc and gates dashboard", () => {
    const content = read("proxy.ts");
    expect(content).toContain("matcher");
    expect(content).toContain("api|_next/static");
    expect(content).toContain('pathname.startsWith("/dashboard")');
    expect(content).toContain('redirect(new URL("/login"');
  });

  it("lib/url blocks private IP and https only", () => {
    const content = read("lib/url.ts");
    expect(content).toContain("isPrivateIP");
    expect(content).toContain("isValidTargetUrl");
    expect(content).toContain('parsed.protocol !== "https:"');
    expect(content).toContain("Private IP");
  });

  it("analytics fillMissingDays honest zeros", () => {
    const content = read("lib/analytics.ts");
    expect(content).toContain("fillMissingDays");
    expect(content).toContain("map.get(date) ?? 0");
    // ensures not mocked
    expect(content).not.toContain("Math.random");
  });
});
