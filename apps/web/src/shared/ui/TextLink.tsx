import { Link, type LinkProps } from "react-router";
import { cx } from "./cx";

/** An in-app link, underlined so it reads as a link without color. */
export function TextLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cx(
        "font-extrabold text-ink underline decoration-ink/40 decoration-2 underline-offset-4 hover:decoration-ink",
        className,
      )}
      {...props}
    />
  );
}
