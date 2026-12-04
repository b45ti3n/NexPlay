import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import { GameCard } from "../components/GameCard";
import type { GameCatalog } from "../lib/gameCatalog";

type GameCatalogPageProps = {
  catalog: GameCatalog;
  onBackToLobby: () => void;
};

export function GameCatalogPage({
  catalog,
  onBackToLobby,
}: GameCatalogPageProps) {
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

        <p className="catalog-notice" role="status">
          {catalog.games.length} jeux chargés depuis les manifestes.
        </p>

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
            <GameCard game={game} key={game.id} />
          ))}
        </div>
      </main>

      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
