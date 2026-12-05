import type { ReactNode } from "react";
import logoUrl from "../../../../../docs/assets/logo.svg";
import { paths } from "../routing/paths";
import { TextLink } from "./TextLink";

type AppShellProps = {
  /** Controls on the right of the header (status, buttons). */
  actions?: ReactNode;
  /** The page's `<main>`. */
  children: ReactNode;
};

/** Header with the logo, the page, and a footer with the accessibility link. */
export function AppShell({ actions, children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col px-[clamp(20px,5vw,72px)] pt-7 pb-6 max-sm:pt-5">
      <header className="flex min-h-14 items-center justify-between gap-6 max-sm:items-start">
        <img
          alt="NexPlay"
          className="block h-auto w-[min(250px,42vw)]"
          height="180"
          src={logoUrl}
          width="500"
        />
        {actions && (
          <div className="flex items-center gap-4 max-sm:flex-col-reverse max-sm:items-end max-sm:gap-2">
            {actions}
          </div>
        )}
      </header>
      {children}
      <footer className="flex justify-center pt-6">
        <TextLink to={paths.accessibility}>Accessibility statement</TextLink>
      </footer>
    </div>
  );
}

type CenteredMainProps = {
  /** Id of the heading that names the section. */
  labelledBy?: string;
  children: ReactNode;
};

/** A single centered column: home, pad and status screens. */
export function CenteredMain({ labelledBy, children }: CenteredMainProps) {
  return (
    <main className="grid flex-1 place-items-center py-18">
      <section
        aria-labelledby={labelledBy}
        className="w-full max-w-180 text-center"
      >
        {children}
      </section>
    </main>
  );
}
