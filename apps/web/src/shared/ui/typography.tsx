import type { ReactNode } from "react";
import { cx } from "./cx";

type TextProps = { className?: string; children: ReactNode };
type HeadingProps = TextProps & { id?: string };

/** The big headline of the console home. */
export function HeroTitle({ id, className, children }: HeadingProps) {
  return (
    <h1
      className={cx(
        "font-display text-hero font-bold tracking-[-0.015em]",
        className,
      )}
      id={id}
    >
      {children}
    </h1>
  );
}

/** The title of any other screen. */
export function PageTitle({ id, className, children }: HeadingProps) {
  return (
    <h1
      className={cx(
        "font-display text-title font-bold tracking-[-0.01em]",
        className,
      )}
      id={id}
    >
      {children}
    </h1>
  );
}

/** A word set on a colored pill inside a heading. */
export function Highlight({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-[1.75rem] bg-blob-mint px-4 leading-[1.1]">
      {children}
    </span>
  );
}

/** The paragraph under a title. */
export function Lead({ className, children }: TextProps) {
  return (
    <p
      className={cx(
        "text-pretty text-[clamp(1.1rem,1.8vw,1.375rem)] leading-snug font-extrabold text-ink-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** A small rounded label above a value or a panel. */
export function Label({ className, children }: TextProps) {
  return (
    <span
      className={cx(
        "font-display text-lg font-semibold text-ink-subtle",
        className,
      )}
    >
      {children}
    </span>
  );
}
