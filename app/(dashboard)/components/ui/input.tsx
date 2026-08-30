import * as React from "react";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  error?: boolean;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, error, ...props }, ref) => {
  return (
    <input
      ref={ref}
      aria-invalid={error || undefined}
      className={[
        "w-full rounded-[var(--radius-control)] border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted",
        "border-border focus:border-accent focus:ring-2 focus:ring-[var(--focus)] focus:outline-none",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        "aria-[invalid]:border-danger aria-[invalid]:focus:border-danger aria-[invalid]:focus:ring-[var(--danger)]/20",
        "[&.is-hover]:border-accent [&.is-focus]:border-accent [&.is-focus]:ring-2 [&.is-focus]:ring-[var(--focus)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
});
Input.displayName = "Input";
