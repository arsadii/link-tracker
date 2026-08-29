export const RESERVED_SLUGS = new Set<string>([
  "admin",
  "api",
  "_next",
  "favicon.ico",
  "login",
  "signup",
  "dashboard",
  "links",
  "_vercel",
  ".well-known",
]);

export const SLUG_REGEX = /^[a-z0-9]([a-z0-9-]{1,30}[a-z0-9])?$/;

export function normalizeSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(normalizeSlug(slug));
}

export function isValidSlug(slug: string): boolean {
  const lower = normalizeSlug(slug);
  if (lower.length < 3 || lower.length > 32) return false;
  return SLUG_REGEX.test(lower) && !isReservedSlug(lower);
}
