import type { ReactNode } from "react";
import { cx } from "./cx";

type PillProps = {
  /** Shows a dot before the text: green when live, hollow otherwise. */
  live?: boolean;
  className?: string;
  children: ReactNode;
};

/** A white status pill, as in the header of the console and the phone. */
export function Pill({ live, className, children }: PillProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2.5 rounded-full bg-card px-5 py-2 font-display text-xl font-semibold whitespace-nowrap shadow-soft max-sm:text-base",
        className,
      )}
    >
      {live !== undefined && (
        <span
          aria-hidden="true"
          className={cx(
            "size-2.5 rounded-full",
            live ? "bg-success-dot" : "border-2 border-ink-subtle",
          )}
        />
      )}
      {children}
    </span>
  );
}
