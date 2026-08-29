/**
 * @vitest-environment node
 */
import { describe, it, expect } from "vitest";
import {
  SLUG_REGEX,
  RESERVED_SLUGS,
  isReservedSlug,
  isValidSlug,
  normalizeSlug,
} from "./slug";

describe("lib/slug regex + reserved + case-insensitive", () => {
  it("exports expected regex pattern", () => {
    expect(SLUG_REGEX.source).toBe("^[a-z0-9]([a-z0-9-]{1,30}[a-z0-9])?$");
  });

  it("exports reserved set with exactly 10 entries", () => {
    const expected = [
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
    ];
    expect(RESERVED_SLUGS.size).toBe(10);
    for (const slug of expected) {
      expect(RESERVED_SLUGS.has(slug)).toBe(true);
    }
  });

  it("normalizeSlug lowercases and trims", () => {
    expect(normalizeSlug(" Promo ")).toBe("promo");
    expect(normalizeSlug("My-Link")).toBe("my-link");
    expect(normalizeSlug("ABC")).toBe("abc");
  });

  it("isReservedSlug blocks reserved case-insensitive", () => {
    expect(isReservedSlug("admin")).toBe(true);
    expect(isReservedSlug("Admin")).toBe(true);
    expect(isReservedSlug("ADMIN")).toBe(true);
    expect(isReservedSlug("api")).toBe(true);
    expect(isReservedSlug("API")).toBe(true);
    expect(isReservedSlug("_next")).toBe(true);
    expect(isReservedSlug("_NEXT")).toBe(true);
    expect(isReservedSlug("favicon.ico")).toBe(true);
    expect(isReservedSlug("FAVICON.ICO")).toBe(true);
    expect(isReservedSlug("login")).toBe(true);
    expect(isReservedSlug("signup")).toBe(true);
    expect(isReservedSlug("dashboard")).toBe(true);
    expect(isReservedSlug("links")).toBe(true);
    expect(isReservedSlug("_vercel")).toBe(true);
    expect(isReservedSlug(".well-known")).toBe(true);
    expect(isReservedSlug(".WELL-KNOWN")).toBe(true);
  });

  it("isReservedSlug allows non-reserved", () => {
    expect(isReservedSlug("admin1")).toBe(false);
    expect(isReservedSlug("my-admin")).toBe(false);
    expect(isReservedSlug("promo")).toBe(false);
  });

  it("isValidSlug accepts valid 3-32 lower alphanumeric + hyphen", () => {
    expect(isValidSlug("abc")).toBe(true);
    expect(isValidSlug("promo")).toBe(true);
    expect(isValidSlug("my-link")).toBe(true);
    expect(isValidSlug("a-b-c")).toBe(true);
    expect(isValidSlug("abc123")).toBe(true);
    expect(isValidSlug("a".repeat(32))).toBe(true);
    expect(isValidSlug("ab1")).toBe(true);
    expect(isValidSlug("promo123")).toBe(true);
  });

  it("isValidSlug is case-insensitive (upper accepted and normalized)", () => {
    expect(isValidSlug("Promo")).toBe(true);
    expect(isValidSlug("PROMO")).toBe(true);
    expect(isValidSlug("My-Link")).toBe(true);
    expect(isValidSlug("AbC")).toBe(true);
  });

  it("isValidSlug rejects too short (<3)", () => {
    expect(isValidSlug("ab")).toBe(false);
    expect(isValidSlug("a")).toBe(false);
    expect(isValidSlug("")).toBe(false);
    expect(isValidSlug("1")).toBe(false);
  });

  it("isValidSlug rejects too long (>32)", () => {
    expect(isValidSlug("a".repeat(33))).toBe(false);
    expect(isValidSlug("a".repeat(50))).toBe(false);
  });

  it("isValidSlug rejects leading/trailing hyphen", () => {
    expect(isValidSlug("-abc")).toBe(false);
    expect(isValidSlug("abc-")).toBe(false);
    expect(isValidSlug("-ab")).toBe(false);
    expect(isValidSlug("-a-")).toBe(false);
  });

  it("isValidSlug rejects reserved slugs", () => {
    expect(isValidSlug("admin")).toBe(false);
    expect(isValidSlug("Admin")).toBe(false);
    expect(isValidSlug("api")).toBe(false);
    expect(isValidSlug("dashboard")).toBe(false);
    expect(isValidSlug("login")).toBe(false);
    expect(isValidSlug("favicon.ico")).toBe(false);
  });

  it("isValidSlug rejects invalid chars underscore, dot, space", () => {
    expect(isValidSlug("ab_c")).toBe(false);
    expect(isValidSlug("ab.c")).toBe(false);
    expect(isValidSlug("ab c")).toBe(false);
    expect(isValidSlug("ab@c")).toBe(false);
  });

  it("isValidSlug rejects slug with consecutive hyphens? allowed per regex", () => {
    // regex allows --, so should be valid if otherwise ok
    expect(isValidSlug("a--b")).toBe(true);
  });
});
