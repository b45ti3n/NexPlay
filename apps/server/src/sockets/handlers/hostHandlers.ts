import { ackError, ackOk } from "@nexplay/protocol";
import type { GameLookup, Room } from "../../store/room";
import type { RoomManager } from "../../store/roomManager";
import type { TypedSocket } from "../types";
import { onRequest } from "../validate";

/**
 * `host:command` (§7), accepted from the room's console or from the host's
 * phone; any other member gets NOT_HOST. Implemented: `selectGame`, `start`,
 * `backToLobby`. The others answer NOT_ALLOWED until their features exist.
 */
export function registerHostHandlers(
  socket: TypedSocket,
  roomManager: RoomManager,
  games: GameLookup,
) {
  const isOperator = (room: Room) => {
    if (socket.data.role === "console") {
      return room.consoleSocketId === socket.id;
    }
    return (
      socket.data.playerId !== undefined && socket.data.playerId === room.hostId
    );
  };

  onRequest(socket, "host:command", (command, ack) => {
    const { roomCode } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (!room) {
      return ack(ackError("NOT_ALLOWED", "This connection is in no room."));
    }
    if (!isOperator(room)) return ack(ackError("NOT_HOST"));

    switch (command.cmd) {
      case "selectGame":
        room.selectGame(command.gameId, games);
        break;
      case "start":
        room.start(games);
        break;
      case "backToLobby":
        room.backToLobby();
        break;
      default:
        return ack(
          ackError("NOT_ALLOWED", `"${command.cmd}" is not available yet.`),
        );
    }
    room.touch();
    ack(ackOk({}));
  });
}
