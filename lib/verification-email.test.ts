/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockHeaders = vi.fn();
vi.mock("next/headers", () => ({ headers: (...args: unknown[]) => mockHeaders(...args) }));

describe("verification email (console delivery)", () => {
  const originalAppUrl = process.env.APP_URL;

  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers());
    delete process.env.APP_URL;
  });

  afterEach(() => {
    if (originalAppUrl === undefined) {
      delete process.env.APP_URL;
    } else {
      process.env.APP_URL = originalAppUrl;
    }
  });

  it("builds a link from forwarded headers", async () => {
    const { buildVerificationUrl } = await import("./verification-email");
    mockHeaders.mockResolvedValue(
      new Headers({ "x-forwarded-host": "links.example.com", "x-forwarded-proto": "https" }),
    );

    expect(await buildVerificationUrl("tok_en-123")).toBe(
      "https://links.example.com/api/auth/verify-email?token=tok_en-123",
    );
  });

  it("uses localhost over http when no proxy headers are present", async () => {
    const { buildVerificationUrl } = await import("./verification-email");

    expect(await buildVerificationUrl("abc")).toBe(
      "http://localhost:3000/api/auth/verify-email?token=abc",
    );
  });

  it("prefers APP_URL and trims its trailing slash", async () => {
    const { buildVerificationUrl } = await import("./verification-email");
    process.env.APP_URL = "https://custom.example.com/";

    expect(await buildVerificationUrl("a+b/c=")).toBe(
      "https://custom.example.com/api/auth/verify-email?token=a%2Bb%2Fc%3D",
    );
  });

  it("prints the verification link to the server console", async () => {
    const { sendVerificationEmail } = await import("./verification-email");
    const info = vi.spyOn(console, "info").mockImplementation(() => {});

    await sendVerificationEmail("user@example.com", "token123");

    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0][0]).toContain("user@example.com");
    expect(info.mock.calls[0][0]).toContain(
      "/api/auth/verify-email?token=token123",
    );
    info.mockRestore();
  });
});
