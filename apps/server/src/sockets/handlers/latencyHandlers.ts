import { ackOk } from "@nexplay/protocol";
import type { RoomManager } from "../../store/roomManager";
import type { TypedSocket } from "../types";
import { onRequest } from "../validate";

/**
 * `rtt:ping` (§10): the ack is the pong, sent right away. The RTT the client
 * measured on its previous ping is recorded for `rtt:report`. Nothing here
 * changes `room:state`, so latency never adds traffic to gameplay messages.
 */
export function registerLatencyHandlers(
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  onRequest(socket, "rtt:ping", (payload, ack) => {
    ack(ackOk({ st: Date.now() }));
    if (payload.rtt === undefined) return;

    const { role, roomCode, playerId } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (!room) return;
    if (role === "pad" && playerId) {
      if (room.players.get(playerId)?.socketId === socket.id) {
        room.recordPlayerRtt(playerId, payload.rtt);
      }
    } else if (role === "console" && room.consoleSocketId === socket.id) {
      room.recordConsoleRtt(payload.rtt);
    }
  });
}
