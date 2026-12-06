import type { ComponentProps } from "react";
import { cx } from "./cx";

/** A white, very rounded panel lifted off the page by a soft shadow. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cx(
        "rounded-card bg-card shadow-card contrast-more:ring-2 contrast-more:ring-ink",
        className,
      )}
      {...props}
    />
  );
}
