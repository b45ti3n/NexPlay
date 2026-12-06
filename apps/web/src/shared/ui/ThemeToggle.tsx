import { useTheme } from "../theme/theme";

/**
 * Switches between the light and dark appearance. A toggle button: the
 * pressed state says "dark mode is on", the icon shows the current mode.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  return (
    <button
      aria-label="Dark mode"
      aria-pressed={dark}
      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-card text-ink shadow-soft transition hover:bg-card-soft active:translate-y-0.5 motion-reduce:transition-none contrast-more:ring-2 contrast-more:ring-ink"
      onClick={toggle}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      type="button"
    >
      <svg
        aria-hidden="true"
        className="size-5.5 fill-none stroke-current"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.25"
        viewBox="0 0 24 24"
      >
        {dark ? (
          // Moon: dark mode is on.
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        ) : (
          // Sun: light mode is on.
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  );
}
