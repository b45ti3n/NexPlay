import type { RoomManager } from "../../store/roomManager";
import type { TypedSocket } from "../types";
import { onEvent } from "../validate";

/**
 * `game:crashed` (§14): the console's watchdog killed the game. The room
 * goes back to the lobby with the `GAME_CRASHED` notice.
 */
export function registerGameHandlers(
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  onEvent(socket, "game:crashed", () => {
    const { role, roomCode } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (role !== "console" || !room || room.consoleSocketId !== socket.id) {
      socket.emit("error", {
        code: "NOT_ALLOWED",
        message: "Only the room's console reports a crashed game.",
      });
      return;
    }
    room.crashGame();
    room.touch();
  });
}
