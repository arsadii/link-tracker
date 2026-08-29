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
const mockDelete = vi.fn();
const mockGet = vi.fn();
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: mockGet,
    set: mockSet,
    delete: mockDelete,
  })),
}));

// Mock db
const mockReturning = vi.fn();
const mockValues = vi.fn(() => ({ returning: mockReturning }));
const mockInsert = vi.fn(() => ({ values: mockValues }));
const mockWhere = vi.fn();
const mockFrom = vi.fn(() => ({ where: mockWhere }));
const mockSelect = vi.fn(() => ({ from: mockFrom }));

vi.mock("./db", () => ({
  db: {
    insert: (...args: unknown[]) => (mockInsert as (...a: unknown[]) => unknown)(...args),
    select: (...args: unknown[]) => (mockSelect as (...a: unknown[]) => unknown)(...args),
  },
}));

vi.mock("./session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    createSession: vi.fn(async () => {}),
    deleteSession: vi.fn(async () => {}),
  };
});

describe("auth Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SESSION_SECRET = "test-secret-at-least-32-chars-long!!";
    mockReturning.mockResolvedValue([{ id: "user-123" }]);
    mockWhere.mockResolvedValue([]);
  });

  it("signup validates input and returns errors for invalid email", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test");
    formData.set("email", "bad-email");
    formData.set("password", "password123");
    const result = await signup(undefined, formData);
    expect(result?.errors?.email).toBeDefined();
    expect(mockInsert).not.toHaveBeenCalled();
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

  it("signup creates user with hashed password and creates session", async () => {
    const { signup } = await import("./auth");
    const { createSession } = await import("./session");
    const formData = new FormData();
    formData.set("name", "Test User");
    formData.set("email", "new@example.com");
    formData.set("password", "password123");

    // mock db: no existing user
    mockWhere.mockResolvedValue([]);

    await expect(signup(undefined, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/dashboard",
    );

    expect(mockInsert).toHaveBeenCalled();
    const insertedValues = (mockValues.mock.calls[0] as unknown[])[0] as {
      email: string;
      name: string;
      passwordHash: string;
    };
    expect(insertedValues.email).toBe("new@example.com");
    expect(insertedValues.name).toBe("Test User");
    expect(insertedValues.passwordHash).toBeDefined();
    expect(insertedValues.passwordHash).not.toBe("password123");

    expect(createSession).toHaveBeenCalledWith("user-123");
    expect(mockRedirect).toHaveBeenCalledWith("/dashboard");
  });

  it("signup returns error on duplicate email", async () => {
    const { signup } = await import("./auth");
    const formData = new FormData();
    formData.set("name", "Test");
    formData.set("email", "dup@example.com");
    formData.set("password", "password123");

    // Simulate DB unique violation
    mockReturning.mockRejectedValue(
      Object.assign(new Error("duplicate key"), { code: "23505" }),
    );
    // Also mock select showing existing? Alternative path is DB error
    mockWhere.mockResolvedValue([]);

    const result = await signup(undefined, formData);
    expect(result?.errors?.email).toBeDefined();
    expect(result?.message).toMatch(/already/i);
  });

  it("login validates and returns error for invalid credentials (user not found)", async () => {
    const { login } = await import("./auth");
    const formData = new FormData();
    formData.set("email", "nouser@example.com");
    formData.set("password", "password123");
    mockWhere.mockResolvedValue([]);

    const result = await login(undefined, formData);
    expect(result?.message).toMatch(/invalid/i);
    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it("login validates password hash and creates session on success", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash("correct123", 10);

    // Reset modules to get fresh login that uses real bcrypt compare
    vi.resetModules();
    // Re-mock after reset? Need to re-setup mocks after resetModules?
    // Skipping intricate, instead test with mocked compare by inserting hash
    // We'll import login again with mocked db returning user with hash
    const { login } = await import("./auth");
    const { createSession } = await import("./session");

    mockWhere.mockResolvedValue([
      { id: "user-123", email: "user@example.com", passwordHash: hash },
    ]);

    const formData = new FormData();
    formData.set("email", "user@example.com");
    formData.set("password", "correct123");

    await expect(login(undefined, formData)).rejects.toThrow(
      "NEXT_REDIRECT:/dashboard",
    );
    expect(createSession).toHaveBeenCalledWith("user-123");
  });

  it("login rejects wrong password without leaking", async () => {
    const bcrypt = await import("bcryptjs");
    const hash = await bcrypt.hash("correct123", 10);
    const { login } = await import("./auth");
    // need to re-mock db after previous reset? ensure mock still
    mockWhere.mockResolvedValue([
      { id: "user-123", email: "user@example.com", passwordHash: hash },
    ]);
    const formData = new FormData();
    formData.set("email", "user@example.com");
    formData.set("password", "wrongpass");

    const result = await login(undefined, formData);
    expect(result?.message).toMatch(/invalid/i);
    expect(result?.message).not.toMatch(/password/i);
  });

  it("logout deletes session and redirects to /login", async () => {
    const { logout } = await import("./auth");
    const { deleteSession } = await import("./session");
    await expect(logout()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(deleteSession).toHaveBeenCalled();
    expect(mockRedirect).toHaveBeenCalledWith("/login");
  });
});
