/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

const mockRevalidatePath = vi.fn();
vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

const mockVerifySession = vi.fn();
vi.mock("./dal", () => ({
  verifySession: (...args: unknown[]) => mockVerifySession(...args),
}));

// Mock db with chainable stubs
const mockReturning = vi.fn();
const mockValues = vi.fn(() => ({ returning: mockReturning }));
const mockInsert = vi.fn(() => ({ values: mockValues }));

const mockWhere = vi.fn();
const mockFrom = vi.fn(() => ({ where: mockWhere }));
const mockSelect = vi.fn(() => ({ from: mockFrom }));

const mockUpdateWhere = vi.fn(() => ({ returning: mockReturning }));
const mockUpdateSet = vi.fn(() => ({ where: mockUpdateWhere }));
const mockUpdate = vi.fn(() => ({ set: mockUpdateSet }));

const mockDeleteWhere = vi.fn(() => ({ returning: mockReturning }));
const mockDelete = vi.fn(() => ({ where: mockDeleteWhere }));

vi.mock("./db", () => ({
  db: {
    insert: (...args: unknown[]) => (mockInsert as (...a: unknown[]) => unknown)(...args),
    select: (...args: unknown[]) => (mockSelect as (...a: unknown[]) => unknown)(...args),
    update: (...args: unknown[]) => (mockUpdate as (...a: unknown[]) => unknown)(...args),
    delete: (...args: unknown[]) => (mockDelete as (...a: unknown[]) => unknown)(...args),
  },
}));

function makeFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) {
    fd.set(k, v);
  }
  return fd;
}

describe("lib/links Server Actions isolation + validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVerifySession.mockResolvedValue({ userId: "user-123", isAuth: true as const });
    mockReturning.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://example.com", userId: "user-123" }]);
    mockWhere.mockResolvedValue([]);
    // default delete/update returning Row
    mockReturning.mockResolvedValue([{ id: "link-1" }]);
  });

  describe("createLink", () => {
    it("validates slug regex - rejects too short", async () => {
      const { createLink } = await import("./links");
      const fd = makeFormData({ slug: "ab", targetUrl: "https://example.com" });
      const result = await createLink(undefined, fd);
      expect(result.errors?.slug).toBeDefined();
      expect(mockInsert).not.toHaveBeenCalled();
    });

    it("rejects reserved slug (case-insensitive)", async () => {
      const { createLink } = await import("./links");
      const fd = makeFormData({ slug: "Admin", targetUrl: "https://example.com" });
      const result = await createLink(undefined, fd);
      expect(result.errors?.slug).toBeDefined();
      expect(result.message).toMatch(/reserved/i);
      expect(mockInsert).not.toHaveBeenCalled();
    });

    it("rejects https only - blocks http", async () => {
      const { createLink } = await import("./links");
      const fd = makeFormData({ slug: "promo", targetUrl: "http://example.com" });
      const result = await createLink(undefined, fd);
      expect(result.errors?.targetUrl).toBeDefined();
      expect(mockInsert).not.toHaveBeenCalled();
    });

    it("rejects private IP targetUrl", async () => {
      const { createLink } = await import("./links");
      const fd = makeFormData({ slug: "promo", targetUrl: "https://10.0.0.1" });
      const result = await createLink(undefined, fd);
      expect(result.errors?.targetUrl).toBeDefined();
      expect(mockInsert).not.toHaveBeenCalled();
    });

    it("stores slug lowercase and collides case-insensitive", async () => {
      const { createLink } = await import("./links");
      // first create with lower should succeed and store lowercase
      const fd1 = makeFormData({ slug: "Promo", targetUrl: "https://example.com" });
      mockReturning.mockResolvedValueOnce([{ id: "link-1", slug: "promo" }]);
      const result1 = await createLink(undefined, fd1);
      expect(result1.success).toBe(true);
      // inspect inserted values
      const inserted = ((mockValues.mock.calls[0] as unknown as unknown[])?.[0] as { slug: string });
      expect(inserted.slug).toBe("promo");

      // second call simulating duplicate lower(slug) violation
      vi.clearAllMocks();
      mockVerifySession.mockResolvedValue({ userId: "user-123", isAuth: true as const });
      // mock db throwing unique violation
      mockReturning.mockRejectedValue(Object.assign(new Error("duplicate key"), { code: "23505" }));
      const fd2 = makeFormData({ slug: "promo", targetUrl: "https://example.com" });
      const result2 = await createLink(undefined, fd2);
      expect(result2.errors?.slug).toBeDefined();
      expect(result2.message).toMatch(/409|already|duplicate/i);
    });

    it("returns 409 duplicate on DB unique violation", async () => {
      const { createLink } = await import("./links");
      mockReturning.mockRejectedValue(Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" }));
      const fd = makeFormData({ slug: "promo", targetUrl: "https://example.com" });
      const result = await createLink(undefined, fd);
      expect(result.errors?.slug).toBeDefined();
      expect(result.message).toMatch(/409|already/i);
    });

    it("enforces isolation - inserts with session userId", async () => {
      const { createLink } = await import("./links");
      mockVerifySession.mockResolvedValue({ userId: "user-999", isAuth: true as const });
      const fd = makeFormData({ slug: "my-slug", targetUrl: "https://example.com" });
      await createLink(undefined, fd);
      const inserted = ((mockValues.mock.calls[0] as unknown as unknown[])?.[0] as { userId: string; slug: string });
      expect(inserted.userId).toBe("user-999");
      expect(inserted.slug).toBe("my-slug");
    });
  });

  describe("updateLink", () => {
    it("only targetUrl allowed - attempt to change slug returns 400", async () => {
      const { updateLink } = await import("./links");
      // mock select returning owned link with slug promo
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://old.com", userId: "user-123" }]);
      const fd = makeFormData({ targetUrl: "https://new.com", slug: "new-slug" });
      const result = await updateLink("link-1", undefined, fd);
      expect(result.message).toMatch(/400|slug/i);
      expect(result.errors?.slug).toBeDefined();
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("re-validates targetUrl on update - rejects http", async () => {
      const { updateLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://old.com", userId: "user-123" }]);
      const fd = makeFormData({ targetUrl: "http://evil.com" });
      const result = await updateLink("link-1", undefined, fd);
      expect(result.errors?.targetUrl).toBeDefined();
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("re-validates targetUrl private IP on update", async () => {
      const { updateLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://old.com", userId: "user-123" }]);
      const fd = makeFormData({ targetUrl: "https://192.168.1.1" });
      const result = await updateLink("link-1", undefined, fd);
      expect(result.errors?.targetUrl).toBeDefined();
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("checks ownership - returns 403/404 for foreign link", async () => {
      const { updateLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://old.com", userId: "other-user" }]);
      const fd = makeFormData({ targetUrl: "https://new.com" });
      const result = await updateLink("link-1", undefined, fd);
      expect(result.message).toMatch(/403|404|not found|forbidden/i);
      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it("updates owned link targetUrl successfully", async () => {
      const { updateLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://old.com", userId: "user-123" }]);
      mockReturning.mockResolvedValue([{ id: "link-1", slug: "promo", targetUrl: "https://new.com" }]);
      const fd = makeFormData({ targetUrl: "https://new.com" });
      const result = await updateLink("link-1", undefined, fd);
      expect(result.success).toBe(true);
      expect(mockUpdate).toHaveBeenCalled();
      const setArg = ((mockUpdateSet.mock.calls[0] as unknown as unknown[])?.[0] as { targetUrl: string });
      expect(setArg.targetUrl).toBe("https://new.com");
    });
  });

  describe("deleteLink", () => {
    it("deletes owned link successfully and revalidates", async () => {
      const { deleteLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", userId: "user-123" }]);
      mockReturning.mockResolvedValue([{ id: "link-1" }]);
      const result = await deleteLink("link-1");
      expect(result.success).toBe(true);
      expect(mockDelete).toHaveBeenCalled();
      expect(mockRevalidatePath).toHaveBeenCalledWith("/dashboard");
    });

    it("returns 403/404 when deleting foreign link", async () => {
      const { deleteLink } = await import("./links");
      mockWhere.mockResolvedValue([{ id: "link-1", slug: "promo", userId: "other-user" }]);
      const result = await deleteLink("link-1");
      expect(result.message).toMatch(/403|404|not found|forbidden/i);
      expect(result.success).not.toBe(true);
      expect(mockDelete).not.toHaveBeenCalled();
    });

    it("returns 404 when link not found", async () => {
      const { deleteLink } = await import("./links");
      mockWhere.mockResolvedValue([]);
      const result = await deleteLink("link-1");
      expect(result.message).toMatch(/404|not found/i);
      expect(mockDelete).not.toHaveBeenCalled();
    });

    it("isolation enforced - delete checks WHERE userId == session.userId", async () => {
      const { deleteLink } = await import("./links");
      mockVerifySession.mockResolvedValue({ userId: "user-abc", isAuth: true as const });
      mockWhere.mockResolvedValue([{ id: "link-1", userId: "user-abc" }]);
      await deleteLink("link-1");
      // Ensure verifySession was called and delete executed with ownership check via select
      expect(mockVerifySession).toHaveBeenCalled();
      expect(mockDelete).toHaveBeenCalled();
    });
  });
});
