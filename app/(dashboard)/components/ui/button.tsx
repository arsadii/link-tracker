import * as React from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-[var(--radius-control)] transition-colors transition-transform outline-none focus-visible:outline-[2px_solid_var(--focus)] focus-visible:outline-offset-2 active:translate-y-px active:brightness-[0.97] disabled:opacity-50 disabled:pointer-events-none [&.is-hover]:brightness-[0.97] [&.is-focus]:outline-[2px_solid_var(--focus)] [&.is-focus]:outline-offset-2 [&.is-active]:translate-y-px [&.is-active]:brightness-[0.97] data-[state=error]:bg-danger data-[state=error]:text-[var(--on-accent)] data-[state=success]:bg-success data-[state=success]:text-[var(--on-accent)]";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-on-accent hover:bg-accent-hover [&.is-hover]:bg-accent-hover",
  secondary:
    "bg-surface border border-border text-foreground hover:bg-background [&.is-hover]:bg-background",
  ghost:
    "bg-transparent text-foreground hover:bg-accent-soft hover:text-accent [&.is-hover]:bg-accent-soft [&.is-hover]:text-accent",
  danger:
    "bg-danger text-[var(--on-accent)] hover:brightness-95 [&.is-hover]:brightness-95",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-9 px-4 text-sm",
};

function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" opacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, disabled, className, children, ...props }, ref) => {
    const cls = [base, variants[variant], sizes[size], className].filter(Boolean).join(" ");
    return (
      <button ref={ref} disabled={disabled || loading} aria-busy={loading || undefined} className={cls} {...props}>
        {loading && <Spinner />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
