import { type RoomState, TIMEOUTS } from "@nexplay/protocol";
import { paths } from "../../../shared/routing/paths";
import { Button } from "../../../shared/ui/Button";
import { FullscreenButton } from "../../../shared/ui/FullscreenButton";
import { AppShell } from "../../../shared/ui/layout";
import { Notice } from "../../../shared/ui/Notice";
import { TextLink } from "../../../shared/ui/TextLink";
import { Eyebrow } from "../../../shared/ui/typography";
import { useRoomActivity } from "../roomActivity";
import { ConnectionBadge, type LobbyStatus } from "./ConnectionBadge";
import { PlayerList } from "./PlayerList";
import { RoomCodePanel } from "./RoomCodePanel";

type LobbyViewProps = {
  room: RoomState;
  status: LobbyStatus;
  /** Server notice or end-of-room explanation. */
  message: string | null;
  /** Absent once the room has ended. */
  onCloseRoom?: () => void;
};

function connectedLabel(room: RoomState): string {
  const count = room.players.filter((player) => player.connected).length;
  if (count === 0) return "Waiting for players";
  return `${count} player${count === 1 ? "" : "s"} connected`;
}

/** The console's lobby: room code, QR code and players, live. */
export function LobbyView({
  room,
  status,
  message,
  onCloseRoom,
}: LobbyViewProps) {
  const activity = useRoomActivity(room);
  const idleMinutes = TIMEOUTS.idleTimeoutMs / 60_000;

  return (
    <AppShell
      actions={
        <>
          <ConnectionBadge status={status} />
          {onCloseRoom && <Button onClick={onCloseRoom}>Close the room</Button>}
          <FullscreenButton />
        </>
      }
    >
      <main className="w-full max-w-280 flex-1 self-center py-[clamp(40px,8vh,80px)] max-sm:py-12">
        <header className="mb-7 flex items-end justify-between gap-6 max-sm:flex-col max-sm:items-start max-sm:gap-3">
          <div>
            <Eyebrow className="mb-3">Game room</Eyebrow>
            <h1 className="text-title leading-tight font-bold tracking-[-0.045em]">
              Everyone is welcome.
            </h1>
          </div>
          <p className="mb-1 shrink-0 text-ink-soft">{connectedLabel(room)}</p>
        </header>

        {status === "reconnecting" && (
          <Notice className="mb-5" role="status" tone="warning">
            The connection to the server was lost. What is shown may be out of
            date.
          </Notice>
        )}
        {message && (
          <Notice className="mb-5" role="alert" tone="error">
            {message}
          </Notice>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] gap-4.5 max-sm:grid-cols-1">
          <RoomCodePanel code={room.code} />
          <PlayerList room={room} />
        </div>

        {!onCloseRoom && (
          <TextLink className="mt-5 inline-block" to={paths.console}>
            Back to home
          </TextLink>
        )}

        <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2.5 border-t border-line pt-4 text-sm max-sm:flex-col">
          <p aria-live="polite" className="text-ink-muted" role="status">
            {activity ??
              "Share the code or the QR code to invite your players."}
          </p>
          <p className="text-ink-subtle">
            Rooms close automatically after {idleMinutes} minutes without
            activity.
          </p>
        </div>
      </main>
    </AppShell>
  );
}
