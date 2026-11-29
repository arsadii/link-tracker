import { act } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("./verify-email-form", () => ({
  VerifyEmailForm: ({ defaultEmail }: { defaultEmail?: string }) => (
    <div data-testid="verify-form" data-email={defaultEmail} />
  ),
}));

describe("/verify-email page", () => {
  it("confirms a fresh signup and passes the email to the resend form", async () => {
    const { default: VerifyEmailPage } = await import("./page");
    const page = await VerifyEmailPage({
      searchParams: Promise.resolve({ email: "user@example.com", sent: "1" }),
    });
    await act(async () => {
      render(page);
    });

    expect(screen.getByRole("heading", { name: /verify your email/i })).toBeInTheDocument();
    expect(screen.getByText(/your account is ready/i)).toBeInTheDocument();
    expect(screen.getByText(/user@example.com/)).toBeInTheDocument();
    expect(screen.getByTestId("verify-form")).toHaveAttribute("data-email", "user@example.com");
  });

  it("explains an invalid or expired link", async () => {
    const { default: VerifyEmailPage } = await import("./page");
    const page = await VerifyEmailPage({ searchParams: Promise.resolve({ error: "invalid" }) });
    await act(async () => {
      render(page);
    });

    expect(screen.getByRole("alert")).toHaveTextContent(/invalid or has expired/i);
  });

  it("explains why login redirected an unverified user", async () => {
    const { default: VerifyEmailPage } = await import("./page");
    const page = await VerifyEmailPage({ searchParams: Promise.resolve({ unverified: "1" }) });
    await act(async () => {
      render(page);
    });

    expect(screen.getByText(/verify your email before logging in/i)).toBeInTheDocument();
  });
});
