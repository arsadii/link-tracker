import * as React from "react";

type Variant = "default" | "neutral" | "success" | "danger";

const variants: Record<Variant, string> = {
  default: "bg-accent-soft text-accent border border-accent/20",
  neutral: "bg-surface text-muted border border-border",
  success: "bg-success/10 text-success border border-success/20",
  danger: "bg-danger-soft text-danger border border-danger/20",
};

export function Badge({
  variant = "default",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium leading-none",
        variants[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
