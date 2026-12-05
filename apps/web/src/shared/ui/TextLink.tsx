import { Link, type LinkProps } from "react-router";
import { cx } from "./cx";

/** An in-app link, underlined so it reads as a link without color. */
export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cx(
        "text-link underline decoration-link/55 underline-offset-4 hover:text-white hover:decoration-current",
        className,
      )}
      {...props}
    />
  );
}
