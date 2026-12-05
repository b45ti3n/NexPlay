import { errorMessage } from "../lib/errorMessages";
import type { ConsoleState } from "../realtime";
import { LobbyPage } from "./LobbyPage";
import { RoomStatusPage } from "./RoomStatusPage";

type ConsoleRoomPageProps = {
  state: ConsoleState;
  onCloseRoom: () => void;
};

function endMessage(state: Extract<ConsoleState, { kind: "ended" }>): string {
  switch (state.reason) {
    case "closed":
      return "This room has been closed.";
    case "replaced":
      return errorMessage({ code: "REPLACED" });
    case "lost":
      return state.error
        ? errorMessage(state.error)
        : "This room is no longer reachable from this screen.";
  }
}

/** The console's room screens, chosen from the session state. */
export function ConsoleRoomPage({ state, onCloseRoom }: ConsoleRoomPageProps) {
  if (state.kind === "active") {
    return (
      <LobbyPage
        message={state.notice ? errorMessage(state.notice) : null}
        onCloseRoom={onCloseRoom}
        room={state.room}
        status={state.link}
      />
    );
  }
  if (state.kind === "ended" && state.room) {
    return (
      <LobbyPage message={endMessage(state)} room={state.room} status="ended" />
    );
  }
  if (state.kind === "ended") {
    return <RoomStatusPage message={endMessage(state)} />;
  }
  return <RoomStatusPage message="Connecting to the room…" pending />;
}
