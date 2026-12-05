import type { ReactNode } from "react";
import { cx } from "./cx";

type TextProps = { className?: string; children: ReactNode };

/** Small uppercase line above a page title. */
export function Eyebrow({ className, children }: TextProps) {
  return (
    <p
      className={cx(
        "mb-4.5 text-sm font-bold uppercase tracking-[0.14em] text-eyebrow",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** The large title of a centered page. */
export function DisplayTitle({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <h1
      className="text-display leading-[1.04] font-bold tracking-[-0.055em]"
      id={id}
    >
      {children}
    </h1>
  );
}

/** The paragraph under a display title. */
export function Lead({ className, children }: TextProps) {
  return (
    <p
      className={cx(
        "mx-auto mt-6 mb-8.5 max-w-135 text-[clamp(1.05rem,2vw,1.25rem)] leading-relaxed text-ink-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Small uppercase label at the top of a panel. */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-kicker">
      {children}
    </p>
  );
}
