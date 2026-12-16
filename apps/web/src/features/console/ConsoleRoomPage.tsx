import type { RoomCode } from "@nexplay/protocol";
import { useEffect } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { type ConsoleState, useConsoleSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { useDevMode, withDevMode } from "../../shared/routing/devMode";
import { paths } from "../../shared/routing/paths";
import { LobbyView } from "./components/LobbyView";
import { RoomStatus } from "./components/RoomStatus";
import { DevOverlay } from "./dev/DevOverlay";
import { NowPlayingView } from "./play/NowPlayingView";
import type { ConsoleRoomContext } from "./roomContext";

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
 * `/console/room/:code` and its child screens: opens the room of the URL
 * (after a reload, this is `room:resume`). A room this screen cannot open
 * sends back home, where the error is shown. `?dev` adds the developer
 * overlay (latency, inputs).
 *
 * In the lobby phase the child route shows (lobby or catalog). Once a game
 * runs, the play screen replaces them, at the lobby URL, so going back to the
 * lobby lands on the lobby.
 */
export function ConsoleRoomPage({ code }: { code: RoomCode }) {
  const { session, state } = useConsoleSession();
  const navigate = useNavigate();
  const devMode = useDevMode();
  const { pathname } = useLocation();
  const lobbyPath = paths.consoleRoom(code);

  useEffect(() => {
    void session.resumeRoom(code).then(() => {
      if (session.store.get().kind === "idle") {
        navigate(withDevMode(paths.console, devMode), { replace: true });
      }
    });
  }, [code, session, navigate, devMode]);

  const closeRoom = async () => {
    const closed = await session.closeRoom();
    if (closed.ok) navigate(withDevMode(paths.console, devMode));
  };

  switch (state.kind) {
    case "active": {
      const context: ConsoleRoomContext = {
        room: state.room,
        session,
        status: state.link,
        message: state.notice ? errorMessage(state.notice) : null,
        devMode,
        onCloseRoom: () => void closeRoom(),
      };
      let screen = <Outlet context={context} />;
      if (state.room.phase !== "lobby") {
        screen =
          pathname === lobbyPath ? (
            <NowPlayingView {...context} />
          ) : (
            <Navigate replace to={withDevMode(lobbyPath, devMode)} />
          );
      }
      return (
        <>
          {screen}
          {devMode && <DevOverlay room={state.room} session={session} />}
        </>
      );
    }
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
