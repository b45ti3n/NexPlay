import { LobbyGameActions } from "./components/LobbyGameActions";
import { LobbyView } from "./components/LobbyView";
import { useConsoleRoom } from "./roomContext";

/** `/console/room/:code`: the lobby of an open room. */
export function ConsoleLobbyRoute() {
  const { room, session, status, message, devMode, onCloseRoom } =
    useConsoleRoom();
  return (
    <LobbyView
      gameActions={
        <LobbyGameActions devMode={devMode} room={room} session={session} />
      }
      message={message}
      onCloseRoom={onCloseRoom}
      room={room}
      status={status}
    />
  );
}
