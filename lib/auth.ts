"use server";

import "server-only";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./schema";
import { SignupSchema, LoginSchema } from "./definitions";
import { createSession, deleteSession } from "./session";
import type { SignupFormState, LoginFormState } from "./definitions";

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
  const existing = await db.select().from(users).where(eq(users.email, email));
  if (existing.length > 0) {
    return {
      errors: { email: ["Email already exists"] },
      message: "Email already exists.",
    };
  }

  const hash = await bcrypt.hash(password, 10);

  try {
    const [user] = await db.insert(users).values({ name, email, passwordHash: hash }).returning();
    if (!user) {
      return { message: "Failed to create user." };
    }
    await createSession(user.id);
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

  redirect("/dashboard");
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

  const rows = await db.select().from(users).where(eq(users.email, email));
  const user = rows[0];

  if (!user) {
    return { message: "Invalid credentials." };
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return { message: "Invalid credentials." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
