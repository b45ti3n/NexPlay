import { type RoomState, TIMEOUTS } from "@nexplay/protocol";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import { LobbyPlayerList } from "../components/LobbyPlayerList";
import { RoomCodePanel } from "../components/RoomCodePanel";
import { useRoomActivity } from "../lib/lobby";

export type LobbyStatus = "online" | "reconnecting" | "ended";

type LobbyPageProps = {
  room: RoomState;
  status: LobbyStatus;
  /** Server notice or end-of-room explanation. */
  message: string | null;
  /** Absent once the room has ended. */
  onCloseRoom?: () => void;
};

const STATUS_LABELS: Record<LobbyStatus, string> = {
  online: "Live",
  reconnecting: "Connection lost",
  ended: "Room closed",
};

const BADGE_CLASSES: Record<LobbyStatus, string> = {
  online: "connected",
  reconnecting: "disconnected",
  ended: "closed",
};

export function LobbyPage({
  room,
  status,
  message,
  onCloseRoom,
}: LobbyPageProps) {
  const activity = useRoomActivity(room);
  const inactivityMinutes = TIMEOUTS.idleTimeoutMs / 60_000;
  const connectedPlayers = room.players.filter(
    (player) => player.connected,
  ).length;
  const roomPhaseLabel =
    connectedPlayers === 0
      ? "Waiting for players"
      : `${connectedPlayers} player${connectedPlayers === 1 ? "" : "s"} connected`;

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <div className="header-actions">
          <span
            className={`connection-badge connection-badge-${BADGE_CLASSES[status]}`}
          >
            <span aria-hidden="true" className="connection-dot" />
            {STATUS_LABELS[status]}
          </span>
          {onCloseRoom && (
            <button
              className="back-to-lobby-button"
              onClick={onCloseRoom}
              type="button"
            >
              Close the room
            </button>
          )}
          <FullscreenButton />
        </div>
      </header>

      <main className="lobby-page">
        <header className="lobby-heading">
          <div>
            <p className="eyebrow">Game room</p>
            <h1>Everyone is welcome.</h1>
          </div>
          <p className="room-phase">{roomPhaseLabel}</p>
        </header>

        {status === "reconnecting" && (
          <p className="connection-notice" role="status">
            The connection to the server was lost. What is shown may be out of
            date.
          </p>
        )}

        {message && (
          <p className="closed-notice" role="alert">
            {message}
          </p>
        )}

        <div className="lobby-grid">
          <RoomCodePanel code={room.code} />
          <LobbyPlayerList room={room} />
        </div>

        {!onCloseRoom && (
          <a className="back-link" href="/">
            Back to home
          </a>
        )}

        <div className="lobby-updates">
          <p aria-live="polite" className="activity-message" role="status">
            {activity ??
              "Share the code or the QR code to invite your players."}
          </p>
          <p className="idle-note">
            Rooms close automatically after {inactivityMinutes} minutes without
            activity.
          </p>
        </div>
      </main>

      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
