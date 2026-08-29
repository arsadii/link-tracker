"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "./db";
import { links } from "./schema";
import { verifySession } from "./dal";
import { isReservedSlug, isValidSlug, normalizeSlug } from "./slug";
import { isValidTargetUrl } from "./url";

type ActionResult = {
  success?: boolean;
  errors?: {
    slug?: string[];
    targetUrl?: string[];
  };
  message?: string;
};

export async function createLink(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await verifySession();

  const rawSlug = (formData.get("slug")?.toString() ?? "").trim();
  const rawTargetUrl = (formData.get("targetUrl")?.toString() ?? "").trim();

  if (isReservedSlug(rawSlug)) {
    return {
      errors: { slug: ["Slug is reserved"] },
      message: "Slug is reserved",
    };
  }

  if (!isValidSlug(rawSlug)) {
    return {
      errors: { slug: ["Invalid slug"] },
      message: "Invalid slug",
    };
  }

  if (!isValidTargetUrl(rawTargetUrl)) {
    return {
      errors: { targetUrl: ["Invalid target URL"] },
      message: "Invalid target URL",
    };
  }

  const slug = normalizeSlug(rawSlug);

  try {
    const [link] = await db
      .insert(links)
      .values({
        slug,
        targetUrl: rawTargetUrl,
        userId: session.userId,
      })
      .returning();

    if (!link) {
      return { message: "Failed to create link" };
    }

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: unknown) {
    const str = String(error).toLowerCase();
    const pgError = error as { code?: string; message?: string; cause?: { code?: string; message?: string } };
    const causeCode = pgError.cause?.code;
    const causeMsg = pgError.cause?.message?.toLowerCase() ?? "";
    if (
      pgError.code === "23505" ||
      causeCode === "23505" ||
      pgError.message?.toLowerCase().includes("duplicate") ||
      causeMsg.includes("duplicate") ||
      pgError.message?.toLowerCase().includes("unique") ||
      causeMsg.includes("unique") ||
      str.includes("duplicate") ||
      str.includes("unique") ||
      str.includes("23505") ||
      str.includes("links_lower_slug_unique") ||
      str.includes("links_slug_unique")
    ) {
      return {
        errors: { slug: ["Slug already exists"] },
        message: "409 Slug already exists",
      };
    }
    return { message: "Database error" };
  }
}

export async function updateLink(
  id: string,
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const session = await verifySession();

  const rows = await db.select().from(links).where(eq(links.id, id));
  const existing = rows[0] as typeof links.$inferSelect | undefined;

  if (!existing) {
    return { message: "404 Not found" };
  }

  if (existing.userId !== session.userId) {
    return { message: "403 Forbidden" };
  }

  const attemptedSlug = formData.get("slug")?.toString();
  if (attemptedSlug !== null && attemptedSlug !== undefined && attemptedSlug.trim() !== "") {
    const normalizedAttempt = normalizeSlug(attemptedSlug);
    const existingNormalized = normalizeSlug(existing.slug);
    if (normalizedAttempt !== existingNormalized) {
      return {
        errors: { slug: ["Slug cannot be changed"] },
        message: "400 Slug is immutable",
      };
    }
  }

  const rawTargetUrl = (formData.get("targetUrl")?.toString() ?? "").trim();

  if (!isValidTargetUrl(rawTargetUrl)) {
    return {
      errors: { targetUrl: ["Invalid target URL"] },
      message: "Invalid target URL",
    };
  }

  try {
    await db
      .update(links)
      .set({ targetUrl: rawTargetUrl })
      .where(eq(links.id, id))
      .returning();

    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    return { message: "Database error" };
  }
}

export async function deleteLink(id: string): Promise<ActionResult> {
  const session = await verifySession();

  const rows = await db.select().from(links).where(eq(links.id, id));
  const existing = rows[0] as typeof links.$inferSelect | undefined;

  if (!existing) {
    return { message: "404 Not found" };
  }

  if (existing.userId !== session.userId) {
    return { message: "403 Forbidden" };
  }

  await db.delete(links).where(eq(links.id, id));

  revalidatePath("/dashboard");
  return { success: true };
}
