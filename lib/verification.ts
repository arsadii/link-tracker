import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "./db";
import { users, verificationTokens } from "./schema";

export const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

// randomBytes(32).toString("base64url") is always 43 URL-safe characters
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function hashVerificationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Issue a token, invalidating any earlier link for the same User. */
export async function issueVerificationToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashVerificationToken(token);

  await db.transaction(async (tx) => {
    await tx.delete(verificationTokens).where(eq(verificationTokens.userId, userId));
    await tx.insert(verificationTokens).values({
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS),
    });
  });

  return token;
}

/**
 * Claim a token and mark its User verified. DELETE ... RETURNING is the claim:
 * only one concurrent request can consume a given token, and expired rows never match.
 */
export async function consumeVerificationToken(
  token: string,
): Promise<{ id: string; email: string } | null> {
  if (!TOKEN_PATTERN.test(token)) {
    return null;
  }

  const tokenHash = hashVerificationToken(token);
  const [claimed] = await db
    .delete(verificationTokens)
    .where(
      and(
        eq(verificationTokens.tokenHash, tokenHash),
        gt(verificationTokens.expiresAt, new Date()),
      ),
    )
    .returning();

  if (!claimed) {
    return null;
  }

  const [user] = await db
    .update(users)
    .set({ emailVerifiedAt: new Date() })
    .where(eq(users.id, claimed.userId))
    .returning({ id: users.id, email: users.email });

  return user ?? null;
}

export async function isEmailVerified(userId: string): Promise<boolean> {
  const rows = await db
    .select({ emailVerifiedAt: users.emailVerifiedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return Boolean(rows[0]?.emailVerifiedAt);
}
