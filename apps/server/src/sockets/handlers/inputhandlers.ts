import type { RoomManager } from "../../store/roomManager";
import type { TypedServer, TypedSocket } from "../types";
import { onEvent } from "../validate";

/**
 * `input` (§9): checked against the player's layout, stamped with the
 * server's receive time `st`, then forwarded to the console as `input:event`.
 * The pad's `t` is passed through untouched: clocks are never compared
 * across devices (§10).
 *
 * TODO(rate limit): token bucket and text/choice limits of §12.
 */
export function registerInputHandlers(
  io: TypedServer,
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  onEvent(socket, "input", (input) => {
    const st = Date.now();
    const { role, roomCode, playerId } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (role !== "pad" || !room || !playerId) {
      socket.emit("error", {
        code: "NOT_ALLOWED",
        message: "This connection has no seat.",
      });
      return;
    }
    if (room.players.get(playerId)?.socketId !== socket.id) return;

    const verdict = room.handleInput(playerId, input);
    if (verdict.kind === "drop") return;
    if (verdict.kind === "reject") {
      socket.emit("error", {
        code: "NOT_ALLOWED",
        message: verdict.message,
      });
      return;
    }
    if (!room.consoleConnected) return;
    io.to(room.consoleSocketId).emit("input:event", {
      ...verdict.input,
      playerId,
      st,
    });
  });
}
