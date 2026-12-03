import { useState } from "react";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { CreateRoomButton } from "../components/CreateRoomButton";
import { FullscreenButton } from "../components/FullscreenButton";

export function HomePage() {
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <FullscreenButton />
      </header>

      <main className="home-page">
        <section aria-labelledby="home-title" className="hero">
          <p className="eyebrow">Jouez ensemble, simplement</p>
          <h1 id="home-title">Le jeu se passe sur grand écran.</h1>
          <p className="hero-description">
            Retrouvez vos amis autour de jeux partagés. Vos téléphones
            deviennent vos manettes.
          </p>
          <CreateRoomButton
            onClick={() =>
              setMessage(
                "La création des salons sera disponible prochainement.",
              )
            }
          />
          {message && (
            <p className="room-feedback" role="status">
              {message}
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
