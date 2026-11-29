/**
 * @vitest-environment node
 */
import { createHash } from "node:crypto";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => {
  const deleteReturning = vi.fn();
  const deleteWhere = vi.fn(() => ({ returning: deleteReturning }));
  const deleteFn = vi.fn(() => ({ where: deleteWhere }));

  const insertValues = vi.fn();
  const insertFn = vi.fn(() => ({ values: insertValues }));

  const updateReturning = vi.fn();
  const updateWhere = vi.fn(() => ({ returning: updateReturning }));
  const updateSet = vi.fn(() => ({ where: updateWhere }));
  const updateFn = vi.fn(() => ({ set: updateSet }));

  const selectLimit = vi.fn();
  const selectWhere = vi.fn(() => ({ limit: selectLimit }));
  const selectFrom = vi.fn(() => ({ where: selectWhere }));
  const selectFn = vi.fn(() => ({ from: selectFrom }));

  return {
    deleteFn,
    deleteWhere,
    deleteReturning,
    insertFn,
    insertValues,
    updateFn,
    updateSet,
    updateWhere,
    updateReturning,
    selectFn,
    selectWhere,
    selectLimit,
  };
});

const txMethods = {
  delete: (...args: unknown[]) => (mocks.deleteFn as (...a: unknown[]) => unknown)(...args),
  insert: (...args: unknown[]) => (mocks.insertFn as (...a: unknown[]) => unknown)(...args),
  update: (...args: unknown[]) => (mocks.updateFn as (...a: unknown[]) => unknown)(...args),
  select: (...args: unknown[]) => (mocks.selectFn as (...a: unknown[]) => unknown)(...args),
};

vi.mock("./db", () => ({
  db: {
    ...txMethods,
    transaction: async (cb: (tx: typeof txMethods) => unknown) => cb(txMethods),
  },
}));

describe("email verification tokens", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteReturning.mockResolvedValue([]);
    mocks.updateReturning.mockResolvedValue([]);
    mocks.selectLimit.mockResolvedValue([]);
  });

  it("issues a random 43-char token and stores only its SHA-256 hash", async () => {
    const { issueVerificationToken } = await import("./verification");
    const token = await issueVerificationToken("user-1");

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const values = mocks.insertValues.mock.calls[0][0] as {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
    };
    expect(values.userId).toBe("user-1");
    expect(values.tokenHash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(values.tokenHash).not.toBe(token);
    expect(values.expiresAt.getTime() - Date.now()).toBeGreaterThan(23 * 60 * 60 * 1000);
    expect(values.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
  });

  it("issuing invalidates earlier tokens before inserting the new one", async () => {
    const { issueVerificationToken } = await import("./verification");
    await issueVerificationToken("user-1");

    expect(mocks.deleteFn).toHaveBeenCalledTimes(1);
    expect(mocks.deleteWhere).toHaveBeenCalledTimes(1);
    expect(mocks.deleteWhere.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.insertFn.mock.invocationCallOrder[0],
    );
  });

  it("consumes a valid token by deleting it and marks the User verified", async () => {
    const { consumeVerificationToken } = await import("./verification");
    mocks.deleteReturning.mockResolvedValue([{ userId: "user-1" }]);
    mocks.updateReturning.mockResolvedValue([{ id: "user-1", email: "user@example.com" }]);

    const token = "a".repeat(43);
    const result = await consumeVerificationToken(token);

    expect(result).toEqual({ id: "user-1", email: "user@example.com" });
    expect(mocks.deleteFn).toHaveBeenCalledTimes(1);
    expect(mocks.updateFn).toHaveBeenCalledTimes(1);
    const setValues = (mocks.updateSet.mock.calls[0] as unknown[])[0] as {
      emailVerifiedAt: Date;
    };
    expect(setValues.emailVerifiedAt).toBeInstanceOf(Date);
  });

  it("rejects malformed tokens without touching the DB", async () => {
    const { consumeVerificationToken } = await import("./verification");
    const result = await consumeVerificationToken("bad token!");

    expect(result).toBeNull();
    expect(mocks.deleteFn).not.toHaveBeenCalled();
    expect(mocks.updateFn).not.toHaveBeenCalled();
  });

  it("rejects unknown or expired tokens without verifying the User", async () => {
    const { consumeVerificationToken } = await import("./verification");
    mocks.deleteReturning.mockResolvedValue([]);

    const result = await consumeVerificationToken("b".repeat(43));

    expect(result).toBeNull();
    expect(mocks.deleteFn).toHaveBeenCalledTimes(1);
    expect(mocks.updateFn).not.toHaveBeenCalled();
  });

  it("returns null if the token was claimed but its User no longer exists", async () => {
    const { consumeVerificationToken } = await import("./verification");
    mocks.deleteReturning.mockResolvedValue([{ userId: "missing-user" }]);
    mocks.updateReturning.mockResolvedValue([]);

    const result = await consumeVerificationToken("c".repeat(43));

    expect(result).toBeNull();
  });

  it("reports verification from emailVerifiedAt", async () => {
    const { isEmailVerified } = await import("./verification");
    mocks.selectLimit.mockResolvedValue([{ emailVerifiedAt: new Date("2026-01-01T00:00:00Z") }]);
    expect(await isEmailVerified("user-1")).toBe(true);

    mocks.selectLimit.mockResolvedValue([{ emailVerifiedAt: null }]);
    expect(await isEmailVerified("user-1")).toBe(false);

    mocks.selectLimit.mockResolvedValue([]);
    expect(await isEmailVerified("missing-user")).toBe(false);
  });
});
