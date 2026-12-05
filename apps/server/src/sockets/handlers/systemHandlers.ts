import type { RoomManager } from "../../store/roomManager";
import type { TypedSocket } from "../types";

export function registerSystemHandlers(
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  socket.onAny(() => {
    const { roomCode } = socket.data;
    if (roomCode) roomManager.get(roomCode)?.touch();
  });

  socket.on("disconnect", () => {
    const { role, roomCode, playerId } = socket.data;
    if (!roomCode) return;
    const room = roomManager.get(roomCode);
    if (!room) return;
    if (role === "pad" && playerId) {
      room.handlePlayerDisconnect(playerId, socket.id);
    } else if (role === "console") {
      room.handleConsoleDisconnect(socket.id);
    }
  });
}
