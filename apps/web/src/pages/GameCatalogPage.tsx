import { useState } from "react";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import { GameCard } from "../components/GameCard";
import type { GameCatalog } from "../lib/gameCatalog";
import type { GameManifest } from "../lib/gameManifest";

type GameCatalogPageProps = {
  catalog: GameCatalog;
  onBackToLobby: () => void;
};

export function GameCatalogPage({
  catalog,
  onBackToLobby,
}: GameCatalogPageProps) {
  const [launchedGame, setLaunchedGame] = useState<GameManifest | null>(null);

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <div className="header-actions">
          <button
            className="back-to-lobby-button"
            onClick={onBackToLobby}
            type="button"
          >
            Retour au salon
          </button>
          <FullscreenButton />
        </div>
      </header>

      <main className="catalog-page">
        <header className="catalog-heading">
          <p className="eyebrow">Catalogue</p>
          <h1>Choisissez votre jeu.</h1>
          <p>Des jeux courts à partager, avec vos téléphones comme manettes.</p>
        </header>

        {catalog.source === "mock" ? (
          <p className="catalog-notice" role="status">
            Catalogue de démonstration — en attente des manifestes de jeux.
          </p>
        ) : (
          <p className="catalog-notice" role="status">
            {catalog.games.length} jeux chargés depuis les manifestes.
          </p>
        )}

        {catalog.invalidManifestCount > 0 && (
          <p className="catalog-warning" role="alert">
            {catalog.invalidManifestCount} manifeste
            {catalog.invalidManifestCount === 1 ? "" : "s"} invalide
            {catalog.invalidManifestCount === 1 ? "" : "s"} ignoré
            {catalog.invalidManifestCount === 1 ? "" : "s"}.
          </p>
        )}

        <div className="game-catalog-grid">
          {catalog.games.map((game) => (
            <GameCard game={game} key={game.id} onLaunch={setLaunchedGame} />
          ))}
        </div>

        {launchedGame && (
          <section aria-live="polite" className="launch-preview" role="status">
            <div>
              <p className="panel-kicker">Lancement simulé</p>
              <h2>{launchedGame.name}</h2>
              <p>
                Le catalogue est prêt. Le démarrage réel sera relié au serveur
                et au moteur de jeu lorsqu’ils seront disponibles.
              </p>
            </div>
            <button
              className="game-launch-button"
              onClick={() => setLaunchedGame(null)}
              type="button"
            >
              Retour au catalogue
            </button>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
