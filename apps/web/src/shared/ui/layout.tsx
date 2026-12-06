import type { ReactNode } from "react";
import { Link } from "react-router";
import { paths } from "../routing/paths";
import { cx } from "./cx";
import { TextLink } from "./TextLink";
import { ThemeToggle } from "./ThemeToggle";

/** The two soft circles in the corners of every screen. */
function Blobs() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute -top-32 -right-28 size-[clamp(280px,32vw,420px)] rounded-full bg-blob-lilac" />
      <div className="absolute -bottom-32 -left-24 size-[clamp(260px,26vw,340px)] rounded-full bg-blob-mint" />
    </div>
  );
}

/** The "nexplay" wordmark, back to the console home. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      className={cx(
        "font-display text-[2.5rem] leading-none font-bold tracking-[-0.01em] max-sm:text-[2.125rem]",
        className,
      )}
      to={paths.console}
    >
      nexplay
    </Link>
  );
}

type AppShellProps = {
  /** Controls on the right of the header (status, buttons). */
  actions?: ReactNode;
  /** The page's `<main>`. */
  children: ReactNode;
};

/*
 * Spacing, on every screen (Tailwind units, 1 = 4px):
 * - page edge: 6 on phones, 10 on tablets, 14 on wide screens; content is a
 *   centered column of at most 6xl (1152px), header and footer included;
 * - between header, page content and footer: 10;
 * - between sections of a page: 8; inside a group: 6; between controls: 3.
 */

/** Page background, header with the wordmark, and the accessibility link. */
export function AppShell({ actions, children }: AppShellProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden px-6 pt-8 pb-6 sm:px-10 lg:px-14">
      <Blobs />
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Wordmark />
          <div className="flex flex-wrap items-center justify-end gap-3">
            {actions}
            <ThemeToggle />
          </div>
        </header>
        {children}
        <footer className="flex justify-center pt-10">
          <TextLink to={paths.accessibility}>Accessibility statement</TextLink>
        </footer>
      </div>
    </div>
  );
}

type NarrowMainProps = {
  /** Id of the heading that names the page. */
  labelledBy?: string;
  className?: string;
  children: ReactNode;
};

/** A single column, phone width: the pad screens and short messages. */
export function NarrowMain({
  labelledBy,
  className,
  children,
}: NarrowMainProps) {
  return (
    <main
      aria-labelledby={labelledBy}
      className={cx(
        "mx-auto flex w-full max-w-md flex-1 flex-col gap-6 pt-10",
        className,
      )}
    >
      {children}
    </main>
  );
}
