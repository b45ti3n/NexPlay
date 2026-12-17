import { ackError, ackOk } from "@nexplay/protocol";
import type { RoomManager } from "../../store/roomManager";
import type { TypedSocket } from "../types";
import { onRequest } from "../validate";

/**
 * `host:command` (§7), minimal version: the console drives the game
 * lifecycle (`selectGame`, `start`, `backToLobby`). Every client gets the
 * new phase through `room:state`.
 *
 * TODO(#42): accept the host's phone, check the player count against the
 * manifest, and add `kick`, `pause`, `resume`, `replay`.
 */
export function registerHostHandlers(
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  onRequest(socket, "host:command", (command, ack) => {
    if (socket.data.role !== "console") return ack(ackError("NOT_HOST"));
    const { roomCode } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (!room || room.consoleSocketId !== socket.id) {
      return ack(ackError("NOT_ALLOWED", "This connection owns no room."));
    }

    switch (command.cmd) {
      case "selectGame":
        room.selectGame(command.gameId);
        break;
      case "start":
        room.startGame();
        break;
      case "backToLobby":
        room.backToLobby();
        break;
      default:
        return ack(
          ackError("NOT_ALLOWED", `"${command.cmd}" is not supported yet.`),
        );
    }
    room.touch();
    ack(ackOk({}));
  });
}
