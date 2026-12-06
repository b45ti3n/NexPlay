import type { RoomCode } from "@nexplay/protocol";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { type ConsoleState, useConsoleSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { paths } from "../../shared/routing/paths";
import { LobbyView } from "./components/LobbyView";
import { RoomStatus } from "./components/RoomStatus";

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

/**
 * `/console/room/:code`: opens the room of the URL (after a reload, this is
 * `room:resume`). A room this screen cannot open sends back home, where the
 * error is shown.
 */
export function ConsoleRoomPage({ code }: { code: RoomCode }) {
  const { session, state } = useConsoleSession();
  const navigate = useNavigate();

  useEffect(() => {
    void session.resumeRoom(code).then(() => {
      if (session.store.get().kind === "idle") {
        navigate(paths.console, { replace: true });
      }
    });
  }, [code, session, navigate]);

  const closeRoom = async () => {
    const closed = await session.closeRoom();
    if (closed.ok) navigate(paths.console);
  };

  switch (state.kind) {
    case "active":
      return (
        <LobbyView
          message={state.notice ? errorMessage(state.notice) : null}
          onCloseRoom={() => void closeRoom()}
          room={state.room}
          status={state.link}
        />
      );
    case "ended":
      return state.room ? (
        <LobbyView
          message={endMessage(state)}
          room={state.room}
          status="ended"
        />
      ) : (
        <RoomStatus message={endMessage(state)} />
      );
    default:
      return <RoomStatus message="Connecting to the room…" pending />;
  }
}
