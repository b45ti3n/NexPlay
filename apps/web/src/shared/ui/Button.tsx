import type { ComponentProps } from "react";
import { cx } from "./cx";

type ButtonVariant = "primary" | "secondary";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "min-h-14 rounded-xl bg-accent px-8 py-3.5 text-lg font-bold text-on-accent enabled:hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70",
  secondary:
    "min-h-11 rounded-md border border-line-control px-4 py-2.5 text-ink-soft hover:border-accent hover:bg-surface-raised max-sm:min-h-9 max-sm:px-2.5 max-sm:py-1.5 max-sm:text-sm",
};

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant };

export function Button({
  variant = "secondary",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cx(
        "cursor-pointer transition-colors motion-reduce:transition-none",
        VARIANTS[variant],
        className,
      )}
      type={type}
      {...props}
    />
  );
}
