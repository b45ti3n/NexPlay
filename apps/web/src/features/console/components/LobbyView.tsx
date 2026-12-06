import { LIMITS, type RoomState, TIMEOUTS } from "@nexplay/protocol";
import { useState } from "react";
import { paths } from "../../../shared/routing/paths";
import { Button } from "../../../shared/ui/Button";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { FullscreenButton } from "../../../shared/ui/FullscreenButton";
import { AppShell } from "../../../shared/ui/layout";
import { Notice } from "../../../shared/ui/Notice";
import { Pill } from "../../../shared/ui/Pill";
import { TextLink } from "../../../shared/ui/TextLink";
import { useRoomActivity } from "../roomActivity";
import { PlayerSlots } from "./PlayerSlots";
import { RoomCodePanel } from "./RoomCodePanel";

export type LobbyStatus = "online" | "reconnecting" | "ended";

type LobbyViewProps = {
  room: RoomState;
  status: LobbyStatus;
  /** Server notice or end-of-room explanation. */
  message: string | null;
  /** Absent once the room has ended. */
  onCloseRoom?: () => void;
};

function statusLabel(status: LobbyStatus, room: RoomState): string {
  if (status === "reconnecting") return "Reconnecting…";
  if (status === "ended") return "Room closed";
  return `Room open · ${room.players.length} of ${LIMITS.maxPlayers}`;
}

/** The console's lobby: room code, QR code and the four seats, live. */
export function LobbyView({
  room,
  status,
  message,
  onCloseRoom,
}: LobbyViewProps) {
  const activity = useRoomActivity(room);
  const idleMinutes = TIMEOUTS.idleTimeoutMs / 60_000;
  const [confirmingClose, setConfirmingClose] = useState(false);
  const seated = room.players.length;

  return (
    <AppShell
      actions={
        <>
          <Pill live={status === "online"}>{statusLabel(status, room)}</Pill>
          {onCloseRoom && (
            <Button onClick={() => setConfirmingClose(true)}>Close room</Button>
          )}
          <FullscreenButton />
        </>
      }
    >
      <main
        aria-label={`Room ${room.code}`}
        className="flex flex-1 flex-col justify-center gap-8 pt-10"
      >
        {status === "reconnecting" && (
          <Notice role="status" tone="warning">
            The connection to the server was lost. What is shown may be out of
            date.
          </Notice>
        )}
        {message && (
          <Notice role="alert" tone="error">
            {message}
          </Notice>
        )}

        <RoomCodePanel code={room.code} />
        <PlayerSlots room={room} />

        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 text-ink-subtle">
          <p aria-live="polite" className="font-extrabold" role="status">
            {activity ??
              "Share the code or the QR code to invite your players."}
          </p>
          {status === "ended" ? (
            <TextLink to={paths.console}>Back to home</TextLink>
          ) : (
            <p>
              Rooms close automatically after {idleMinutes} minutes without
              activity.
            </p>
          )}
        </div>
      </main>

      {onCloseRoom && (
        <ConfirmDialog
          confirmLabel="Close room"
          onCancel={() => setConfirmingClose(false)}
          onConfirm={() => {
            setConfirmingClose(false);
            onCloseRoom();
          }}
          open={confirmingClose && status !== "ended"}
          title="Close this room?"
        >
          {seated === 0
            ? "The code will stop working."
            : `${seated === 1 ? "The player" : `All ${seated} players`} will be sent out, and the code will stop working.`}
        </ConfirmDialog>
      )}
    </AppShell>
  );
}
