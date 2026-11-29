"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./schema";
import { SignupSchema, LoginSchema } from "./definitions";
import { createSession, deleteSession } from "./session";
import { issueVerificationToken } from "./verification";
import { sendVerificationEmail } from "./verification-email";
import type {
  SignupFormState,
  LoginFormState,
  ResendVerificationFormState,
} from "./definitions";

export async function signup(
  _prevState: SignupFormState,
  formData: FormData,
): Promise<SignupFormState> {
  const validated = SignupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "Invalid fields. Failed to create account.",
    };
  }

  const { name, email, password } = validated.data;

  // Optimistic duplicate check for immediate feedback; DB unique constraint is still authoritative
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing.length > 0) {
    return {
      errors: { email: ["Email already exists"] },
      message: "Email already exists.",
    };
  }

  const hash = await bcrypt.hash(password, 10);
  let newUserId: string | undefined;

  try {
    const [user] = await db.insert(users).values({ name, email, passwordHash: hash }).returning();
    if (!user) {
      return { message: "Failed to create user." };
    }
    newUserId = user.id;
  } catch (error: unknown) {
    // Drizzle Postgres unique violation code 23505 or message contains duplicate
    const pgError = error as { code?: string; message?: string };
    if (pgError.code === "23505" || pgError.message?.toLowerCase().includes("duplicate")) {
      return {
        errors: { email: ["Email already exists"] },
        message: "Email already exists.",
      };
    }
    // Also check for duplicate via select fallback? If insert threw but we want to handle, return generic
    return { message: "Database error. Failed to create account." };
  }

  if (!newUserId) {
    return { message: "Failed to create user." };
  }

  const token = await issueVerificationToken(newUserId);
  await sendVerificationEmail(email, token);

  // No session until the email is verified — the dashboard is gated on emailVerifiedAt.
  redirect(`/verify-email?email=${encodeURIComponent(email)}&sent=1`);
}

export async function login(
  _prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const validated = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return {
      errors: validated.error.flatten().fieldErrors,
      message: "Invalid fields. Failed to log in.",
    };
  }

  const { email, password } = validated.data;

  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];

  if (!user) {
    return { message: "Invalid credentials." };
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return { message: "Invalid credentials." };
  }

  if (!user.emailVerifiedAt) {
    redirect(`/verify-email?email=${encodeURIComponent(email)}&unverified=1`);
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function resendVerificationEmail(
  _prevState: ResendVerificationFormState,
  formData: FormData,
): Promise<ResendVerificationFormState> {
  const validated = SignupSchema.shape.email.safeParse(formData.get("email"));
  if (!validated.success) {
    return {
      errors: { email: ["Enter a valid email address."] },
      message: "Enter a valid email address.",
    };
  }

  const email = validated.data;
  const rows = await db
    .select({ id: users.id, emailVerifiedAt: users.emailVerifiedAt })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  const user = rows[0];

  // Same outcome for unknown and already-verified addresses: no account enumeration.
  if (!user || user.emailVerifiedAt) {
    return {
      success: true,
      message: "If that account needs verification, a new link is on its way.",
    };
  }

  const token = await issueVerificationToken(user.id);
  await sendVerificationEmail(email, token);
  return {
    success: true,
    message: "Verification link sent. Check the server console for the link.",
  };
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
