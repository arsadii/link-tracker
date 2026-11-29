"use server";

import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { decrypt } from "./session";
import { isEmailVerified } from "./verification";

export const verifySession = cache(async () => {
  const cookie = (await cookies()).get("session")?.value;
  const session = await decrypt(cookie);

  if (!session?.userId) {
    redirect("/login");
  }

  // Authoritative gate: proxy.ts only checks that a cookie exists.
  if (!(await isEmailVerified(session.userId))) {
    redirect("/verify-email");
  }

  return { isAuth: true as const, userId: session.userId };
});
