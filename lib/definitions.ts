import { z } from "zod";
import { SLUG_REGEX, RESERVED_SLUGS } from "./slug";
import { isValidTargetUrl } from "./url";

export const SlugSchema = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .pipe(
    z
      .string()
      .min(3, { message: "Slug must be at least 3 characters" })
      .max(32, { message: "Slug must be at most 32 characters" })
      .regex(SLUG_REGEX, { message: "Invalid slug format" })
      .refine((val) => !RESERVED_SLUGS.has(val), {
        message: "Slug is reserved",
      }),
  );

export const TargetUrlSchema = z
  .string()
  .trim()
  .min(1, { message: "Target URL is required" })
  .refine(
    (val) => {
      try {
        // ensure it's a URL structure first
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Invalid URL" },
  )
  .refine((val) => isValidTargetUrl(val), {
    message: "Target URL must be https and not a private IP",
  });

export const SignupSchema = z.object({
  name: z
    .string()
    .min(1, { message: "Name is required" })
    .trim(),
  email: z
    .string()
    .email({ message: "Please enter a valid email." })
    .trim(),
  password: z
    .string()
    .min(8, { message: "Be at least 8 characters long." })
    .trim(),
});

export const LoginSchema = z.object({
  email: z
    .string()
    .email({ message: "Please enter a valid email." })
    .trim(),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .trim(),
});

export type SignupFormState =
  | {
      errors?: {
        name?: string[];
        email?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export type LoginFormState =
  | {
      errors?: {
        email?: string[];
        password?: string[];
      };
      message?: string;
    }
  | undefined;

export type ResendVerificationFormState =
  | {
      errors?: {
        email?: string[];
      };
      message?: string;
      success?: boolean;
    }
  | undefined;

export type LinkFormState =
  | {
      errors?: {
        slug?: string[];
        targetUrl?: string[];
      };
      message?: string;
      success?: boolean;
    }
  | undefined;
