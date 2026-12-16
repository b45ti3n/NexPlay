import type { ComponentProps } from "react";
import { Link, type LinkProps } from "react-router";
import { cx } from "./cx";

type ButtonVariant = "primary" | "secondary" | "danger";
type ButtonSize = "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  // Mint clay: a solid shade under it that flattens when pressed.
  primary:
    "mb-2 bg-primary text-on-primary shadow-clay enabled:hover:bg-primary-hover enabled:active:translate-y-1 enabled:active:shadow-clay-pressed",
  secondary:
    "bg-card text-ink shadow-soft enabled:hover:bg-card-soft enabled:active:translate-y-0.5 contrast-more:ring-2 contrast-more:ring-ink",
  // For an action that cannot be undone, once confirmed.
  danger:
    "bg-danger-bg text-danger-ink shadow-soft enabled:active:translate-y-0.5 contrast-more:ring-2 contrast-more:ring-danger-ink",
};

const SIZES: Record<ButtonSize, string> = {
  md: "h-11 px-6 text-lg",
  lg: "h-19 px-12 text-[1.75rem]",
};

type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

type ButtonProps = ComponentProps<"button"> & ButtonStyle;

const BASE =
  "inline-flex cursor-pointer items-center justify-center rounded-full font-display font-bold transition motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cx(BASE, VARIANTS[variant], SIZES[size], className)}
      type={type}
      {...props}
    />
  );
}

/**
 * A link that looks like a button: for an action that only opens another
 * page ("Choose a game"), so it stays a real link (middle-click, back button).
 */
export function ButtonLink({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: LinkProps & ButtonStyle) {
  return (
    <Link
      className={cx(
        BASE,
        // A link is never disabled: the `enabled:` effects apply always.
        VARIANTS[variant].replaceAll("enabled:", ""),
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
