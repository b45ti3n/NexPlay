import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { CreateRoomButton } from "../components/CreateRoomButton";
import { FullscreenButton } from "../components/FullscreenButton";
import { errorMessage } from "../lib/errorMessages";
import type { ClientError } from "../realtime";

type HomePageProps = {
  error: ClientError | null;
  isCreatingRoom: boolean;
  onCreateRoom: () => void;
};

export function HomePage({
  error,
  isCreatingRoom,
  onCreateRoom,
}: HomePageProps) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <FullscreenButton />
      </header>

      <main className="home-page">
        <section aria-labelledby="home-title" className="hero">
          <p className="eyebrow">Play together, simply</p>
          <h1 id="home-title">The game plays on the big screen.</h1>
          <p className="hero-description">
            Gather your friends around shared games. Your phones become your
            controllers.
          </p>
          <CreateRoomButton isLoading={isCreatingRoom} onClick={onCreateRoom} />
          {error && (
            <p className="room-feedback room-feedback-error" role="alert">
              {errorMessage(error)}
            </p>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
