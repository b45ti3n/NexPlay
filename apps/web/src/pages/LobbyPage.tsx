import { TIMEOUTS } from "@nexplay/protocol";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import { LobbyPlayerList } from "../components/LobbyPlayerList";
import { RoomCodePanel } from "../components/RoomCodePanel";
import type { LobbySession } from "../lib/lobby";

type LobbyPageProps = {
  onCloseRoom: () => void;
  onOpenCatalog: () => void;
  routeError: string | null;
  session: LobbySession;
};

function connectionLabel(session: LobbySession) {
  if (session.connection === "closed") return "Salon fermé";
  if (session.connection === "disconnected") return "Connexion interrompue";
  return "En direct";
}

export function LobbyPage({
  onCloseRoom,
  onOpenCatalog,
  routeError,
  session,
}: LobbyPageProps) {
  const inactivityMinutes = TIMEOUTS.idleTimeoutMs / 60_000;
  const connectedPlayers = session.room.players.filter(
    (player) => player.connected,
  ).length;
  const roomPhaseLabel =
    connectedPlayers === 0
      ? "En attente des joueurs"
      : `${connectedPlayers} joueur${connectedPlayers === 1 ? "" : "s"} connecté${connectedPlayers === 1 ? "" : "s"}`;

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <div className="header-actions">
          <span
            className={`connection-badge connection-badge-${session.connection}`}
          >
            <span aria-hidden="true" className="connection-dot" />
            {connectionLabel(session)}
          </span>
          <button
            className="back-to-lobby-button"
            onClick={onCloseRoom}
            type="button"
          >
            Fermer le salon
          </button>
          <FullscreenButton />
        </div>
      </header>

      <main className="lobby-page">
        <header className="lobby-heading">
          <div>
            <p className="eyebrow">Salon de jeu</p>
            <h1>Tout le monde est le bienvenu.</h1>
          </div>
          <p className="room-phase">{roomPhaseLabel}</p>
        </header>

        {session.connection === "disconnected" && (
          <p className="connection-notice" role="status">
            La connexion au serveur a été interrompue. Les données affichées
            peuvent ne plus être à jour.
          </p>
        )}

        {session.connection === "closed" && (
          <p className="closed-notice" role="alert">
            {session.closeReason ??
              "Le serveur a fermé ce salon après une période d’inactivité."}
          </p>
        )}

        {routeError && (
          <p className="closed-notice" role="alert">
            {routeError}
          </p>
        )}

        <div className="lobby-grid">
          <RoomCodePanel code={session.room.code} />
          <LobbyPlayerList room={session.room} />
        </div>

        <div className="catalogue-action">
          <p>La partie commence dès que vous choisissez un jeu.</p>
          <button
            className="catalogue-button"
            onClick={onOpenCatalog}
            type="button"
          >
            Choisir un jeu
          </button>
        </div>

        <div className="lobby-updates">
          <p aria-live="polite" className="activity-message" role="status">
            {session.activity ??
              "Partagez le code ou le QR pour inviter vos joueurs."}
          </p>
          <p className="idle-note">
            Les salons connectés se ferment automatiquement après{" "}
            {inactivityMinutes} minutes sans activité.
          </p>
        </div>
      </main>

      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
