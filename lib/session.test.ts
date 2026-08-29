/**
 * @vitest-environment node
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

vi.mock("server-only", () => ({}));

// Mock next/headers before importing lib/session
const mockSet = vi.fn();
const mockGet = vi.fn();
const mockDelete = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockGet,
    set: mockSet,
    delete: mockDelete,
  })),
}));

const SESSION_SECRET = "test-secret-at-least-32-chars-long!!";

describe("lib/session encrypt/decrypt", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.SESSION_SECRET = SESSION_SECRET;
  });

  it("encrypt returns a JWT string with 3 parts", async () => {
    const { encrypt } = await import("./session");
    const token = await encrypt({ userId: "user-123" });
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);
  });

  it("decrypt returns payload for valid token", async () => {
    const { encrypt, decrypt } = await import("./session");
    const token = await encrypt({ userId: "user-abc" });
    const payload = await decrypt(token);
    expect(payload).not.toBeNull();
    expect(payload?.userId).toBe("user-abc");
  });

  it("decrypt returns null for tampered token", async () => {
    const { decrypt } = await import("./session");
    const result = await decrypt("invalid.token.here");
    expect(result).toBeNull();
  });

  it("roundtrip preserves userId across encrypt/decrypt", async () => {
    const { encrypt, decrypt } = await import("./session");
    const userId = "550e8400-e29b-41d4-a716-446655440000";
    const token = await encrypt({ userId });
    const payload = await decrypt(token);
    expect(payload?.userId).toBe(userId);
  });

  it("encrypt/decrypt respects 7d expiry (exp claim present)", async () => {
    const { encrypt, decrypt } = await import("./session");
    const token = await encrypt({ userId: "u1" });
    const payload = await decrypt(token);
    // jose payload should have exp, iat
    expect(payload).toHaveProperty("exp");
    expect(payload).toHaveProperty("iat");
  });

  it("decrypt returns null for token signed with different secret", async () => {
    const { encrypt } = await import("./session");
    const token = await encrypt({ userId: "u1" });
    // Change secret
    process.env.SESSION_SECRET = "different-secret-at-least-32-chars-long!!";
    vi.resetModules();
    const { decrypt: decryptWithNewSecret } = await import("./session");
    const result = await decryptWithNewSecret(token);
    expect(result).toBeNull();
  });
});

describe("lib/session createSession/deleteSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SESSION_SECRET = SESSION_SECRET;
    mockGet.mockReturnValue(undefined);
  });

  it("createSession sets httpOnly sameSite=lax session cookie with 7d expiry", async () => {
    const { createSession } = await import("./session");
    await createSession("user-123");

    expect(mockSet).toHaveBeenCalledTimes(1);
    const [name, value, opts] = mockSet.mock.calls[0];
    expect(name).toBe("session");
    expect(typeof value).toBe("string");
    expect(value.split(".")).toHaveLength(3);
    expect(opts).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    // expires should be ~7 days from now
    const expires: Date = opts.expires;
    expect(expires instanceof Date).toBe(true);
    const diff = expires.getTime() - Date.now();
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    expect(diff).toBeGreaterThan(sevenDays - 1000 * 60);
    expect(diff).toBeLessThan(sevenDays + 1000 * 60);
  });

  it("deleteSession deletes session cookie", async () => {
    const { deleteSession } = await import("./session");
    await deleteSession();
    expect(mockDelete).toHaveBeenCalledWith("session");
  });
});
