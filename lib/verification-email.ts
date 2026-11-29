import "server-only";

import { headers } from "next/headers";

/** Build the public verification URL, preferring an explicit APP_URL when configured. */
export async function buildVerificationUrl(token: string): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = (process.env.APP_URL ?? `${protocol}://${host}`).replace(/\/$/, "");

  return `${origin}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
}

/**
 * Console-only delivery for this project: no email provider is configured, so the
 * link is printed on the server. Swap this function for a real provider later.
 */
export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const url = await buildVerificationUrl(token);
  console.info(`[VerificationEmail] to ${email}: ${url}`);
}
