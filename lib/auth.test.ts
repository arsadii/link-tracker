/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

const mockSet = vi.fn();
const mockDeleteCookie = vi.fn();
const mockGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockGet,
    set: mockSet,
    delete: mockDeleteCookie,
  })),
}));

const mocks = vi.hoisted(() => {
  const mockReturning = vi.fn();
  const mockValues = vi.fn(() => ({ returning: mockReturning }));
  const mockInsert = vi.fn(() => ({ values: mockValues }));
  const mockLimit = vi.fn();
  const mockWhere = vi.fn(() => ({ limit: mockLimit }));
  const mockFrom = vi.fn(() => ({ where: mockWhere }));
  const mockSelect = vi.fn(() => ({ from: mockFrom }));
  return { mockReturning, mockValues, mockInsert, mockLimit, mockWhere, mockFrom, mockSelect };
});

vi.mock("./db", () => ({
  db: {
    insert: (...args: unknown[]) => (mocks.mockInsert as (...a: unknown[]) => unknown)(...args),
    select: (...args: unknown[]) => (mocks.mockSelect as (...a: unknown[]) => unknown)(...args),
  },
}));

const verificationMocks = vi.hoisted(() => ({
  issueVerificationToken: vi.fn(),
  consumeVerificationToken: vi.fn(),
  isEmailVerified: vi.fn(),
}));
vi.mock("./verification", () => verificationMocks);

const emailMocks = vi.hoisted(() => ({ sendVerificationEmail: vi.fn() }));
vi.mock("./verification-email", () => emailMocks);

const sessionMocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  deleteSession: vi.fn(),
}));
vi.mock("./session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return { ...actual, ...sessionMocks };
});

describe("auth Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SESSION_SECRET = "test-secret-at-least-32-chars-long!!";
    mocks.mockReturning.mockResolvedValue([{ id: "user-123" }]);
    mocks.mockLimit.mockResolvedValue([]);
    verificationMocks.issueVerificationToken.mockResolvedValue("verification-token");
    emailMocks.sendVerificationEmail.mockResolvedValue(undefined);
  });

  it("signup validates input and returns errors for invalid email", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test");
    formData.set("email", "bad-email");
    formData.set("password", "password123");
    const result = await signup(undefined, formData);
    expect(result?.errors?.email).toBeDefined();
    expect(mocks.mockInsert).not.toHaveBeenCalled();
  });

  it("signup validates password length", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test");
    formData.set("email", "user@example.com");
    formData.set("password", "short");
    const result = await signup(undefined, formData);
    expect(result?.errors?.password).toBeDefined();
  });

  it("signup creates user, sends a verification link and does not create a session", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test User");
    formData.set("email", "new@example.com");
    formData.set("password", "password123");

    await expect(signup(undefined, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/verify-email?email=new%40example.com&sent=1",
    );

    expect(mocks.mockInsert).toHaveBeenCalled();
    const insertedValues = (mocks.mockValues.mock.calls[0] as unknown[])[0] as {
      email: string;
      name: string;
      passwordHash: string;
    };
    expect(insertedValues.email).toBe("new@example.com");
    expect(insertedValues.name).toBe("Test User");
    expect(insertedValues.passwordHash).toBeDefined();
    expect(insertedValues.passwordHash).not.toBe("password123");

    expect(verificationMocks.issueVerificationToken).toHaveBeenCalledWith("user-123");
    expect(emailMocks.sendVerificationEmail).toHaveBeenCalledWith(
      "new@example.com",
      "verification-token",
    );
    expect(sessionMocks.createSession).not.toHaveBeenCalled();
  });

  it("signup returns error on duplicate email", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test");
    formData.set("email", "dup@example.com");
    formData.set("password", "password123");

    mocks.mockReturning.mockRejectedValue(
      Object.assign(new Error("duplicate key"), { code: "23505" }),
    );

    const result = await signup(undefined, formData);
    expect(result?.errors?.email).toBeDefined();
    expect(result?.message).toMatch(/already/i);
    expect(verificationMocks.issueVerificationToken).not.toHaveBeenCalled();
  });

  it("login validates and returns error for invalid credentials (user not found)", async () => {
    const { login } = await import("./auth");
    const formData = new FormData();
    formData.set("email", "nouser@example.com");
    formData.set("password", "password123");
    mocks.mockLimit.mockResolvedValue([]);

    const result = await login(undefined, formData);
    expect(result?.message).toMatch(/invalid/i);
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("login creates a session for a verified user", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash("correct123", 10);
    const { login } = await import("./auth");

    mocks.mockLimit.mockResolvedValue([
      {
        id: "user-123",
        email: "user@example.com",
        passwordHash: hash,
        emailVerifiedAt: new Date("2026-01-01T00:00:00Z"),
      },
    ]);

    const formData = new FormData();
    formData.set("email", "user@example.com");
    formData.set("password", "correct123");

    await expect(login(undefined, formData)).rejects.toThrow("NEXT_REDIRECT:/dashboard");
    expect(sessionMocks.createSession).toHaveBeenCalledWith("user-123");
  });

  it("login sends an unverified user to /verify-email without a session", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash("correct123", 10);
    const { login } = await import("./auth");

    mocks.mockLimit.mockResolvedValue([
      {
        id: "user-123",
        email: "user@example.com",
        passwordHash: hash,
        emailVerifiedAt: null,
      },
    ]);

    const formData = new FormData();
    formData.set("email", "user@example.com");
    formData.set("password", "correct123");

    await expect(login(undefined, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/verify-email?email=user%40example.com&unverified=1",
    );
    expect(sessionMocks.createSession).not.toHaveBeenCalled();
  });

  it("login rejects wrong password without leaking", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash("correct123", 10);
    const { login } = await import("./auth");
    mocks.mockLimit.mockResolvedValue([
      {
        id: "user-123",
        email: "user@example.com",
        passwordHash: hash,
        emailVerifiedAt: new Date(),
      },
    ]);
    const formData = new FormData();
    formData.set("email", "user@example.com");
    formData.set("password", "wrongpass");

    const result = await login(undefined, formData);
    expect(result?.message).toMatch(/invalid/i);
    expect(result?.message).not.toMatch(/password/i);
  });

  it("resend validates the email before touching the DB", async () => {
    const { resendVerificationEmail } = await import("./auth");
    const formData = new FormData();
    formData.set("email", "not-an-email");

    const result = await resendVerificationEmail(undefined, formData);
    expect(result?.errors?.email).toBeDefined();
    expect(mocks.mockSelect).not.toHaveBeenCalled();
    expect(verificationMocks.issueVerificationToken).not.toHaveBeenCalled();
  });

  it("resend issues a fresh token for an unverified account", async () => {
    const { resendVerificationEmail } = await import("./auth");
    mocks.mockLimit.mockResolvedValue([{ id: "user-123", emailVerifiedAt: null }]);
    const formData = new FormData();
    formData.set("email", "user@example.com");

    const result = await resendVerificationEmail(undefined, formData);
    expect(result?.success).toBe(true);
    expect(verificationMocks.issueVerificationToken).toHaveBeenCalledWith("user-123");
    expect(emailMocks.sendVerificationEmail).toHaveBeenCalledWith(
      "user@example.com",
      "verification-token",
    );
  });

  it("resend gives the same generic answer for unknown and already-verified accounts", async () => {
    const { resendVerificationEmail } = await import("./auth");
    const formData = new FormData();
    formData.set("email", "user@example.com");

    mocks.mockLimit.mockResolvedValue([]);
    const unknown = await resendVerificationEmail(undefined, formData);
    mocks.mockLimit.mockResolvedValue([{ id: "user-123", emailVerifiedAt: new Date() }]);
    const verified = await resendVerificationEmail(undefined, formData);

    expect(unknown?.message).toBe(verified?.message);
    expect(verificationMocks.issueVerificationToken).not.toHaveBeenCalled();
  });

  it("logout deletes session and redirects to /login", async () => {
    const { logout } = await import("./auth");
    await expect(logout()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(sessionMocks.deleteSession).toHaveBeenCalled();
    expect(mockRedirect).toHaveBeenCalledWith("/login");
  });
});
