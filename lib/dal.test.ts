/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockGet = vi.fn();
const mockDecrypt = vi.fn();
const mockIsEmailVerified = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockGet,
  })),
}));

vi.mock("./session", async (importOriginal) => {
  const actual = await importOriginal() as Record<string, unknown>;
  return {
    ...actual,
    decrypt: mockDecrypt,
  };
});

vi.mock("./verification", () => ({
  isEmailVerified: (...args: unknown[]) => mockIsEmailVerified(...args),
}));

// mock next/navigation redirect to throw so we can assert
const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

describe("verifySession DAL", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsEmailVerified.mockResolvedValue(true);
  });

  it("returns session with userId when cookie is valid and email is verified", async () => {
    mockGet.mockReturnValue({ value: "valid-token" });
    mockDecrypt.mockResolvedValue({ userId: "user-123", exp: 9999999999 });

    const { verifySession } = await import("./dal");
    const session = await verifySession();
    expect(session).toEqual(expect.objectContaining({ userId: "user-123", isAuth: true }));
    expect(mockDecrypt).toHaveBeenCalledWith("valid-token");
    expect(mockIsEmailVerified).toHaveBeenCalledWith("user-123");
  });

  it("redirects an unverified User to /verify-email even with a valid session", async () => {
    mockGet.mockReturnValue({ value: "valid-token" });
    mockDecrypt.mockResolvedValue({ userId: "user-123" });
    mockIsEmailVerified.mockResolvedValue(false);

    const { verifySession } = await import("./dal");
    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/verify-email");
    expect(mockRedirect).toHaveBeenCalledWith("/verify-email");
  });

  it("redirects to /login when no session cookie", async () => {
    mockGet.mockReturnValue(undefined);
    mockDecrypt.mockResolvedValue(null);

    const { verifySession } = await import("./dal");
    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(mockRedirect).toHaveBeenCalledWith("/login");
    expect(mockIsEmailVerified).not.toHaveBeenCalled();
  });

  it("redirects to /login when decrypt returns null (tampered/invalid)", async () => {
    mockGet.mockReturnValue({ value: "bad-token" });
    mockDecrypt.mockResolvedValue(null);

    const { verifySession } = await import("./dal");
    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/login");
  });

  it("redirects to /login when payload missing userId", async () => {
    mockGet.mockReturnValue({ value: "token-no-user" });
    mockDecrypt.mockResolvedValue({ foo: "bar" });

    const { verifySession } = await import("./dal");
    await expect(verifySession()).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});
