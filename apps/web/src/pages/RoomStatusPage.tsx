import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";

type RoomStatusPageProps = {
  message: string;
  /** Waiting for the server (polite status) rather than a final state. */
  pending?: boolean;
};

export function RoomStatusPage({
  message,
  pending = false,
}: RoomStatusPageProps) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
      </header>
      <main className="home-page">
        <section className="hero">
          <p
            className={pending ? "connection-notice" : "closed-notice"}
            role={pending ? "status" : "alert"}
          >
            {message}
          </p>
          {!pending && (
            <a className="back-link" href="/">
              Back to home
            </a>
          )}
        </section>
      </main>
      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
