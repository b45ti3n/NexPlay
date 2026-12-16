import { ackError, ackOk, type PlayerId } from "@nexplay/protocol";
import type { RoomManager } from "../../store/roomManager";
import type { TypedServer, TypedSocket } from "../types";
import { onRequest } from "../validate";

/** `pad:layout` (§8): the console sets what the phones display. */
export function registerPadHandlers(
  io: TypedServer,
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  onRequest(socket, "pad:layout", (payload, ack) => {
    if (socket.data.role !== "console") return ack(ackError("NOT_ALLOWED"));
    const { roomCode } = socket.data;
    const room = roomCode ? roomManager.get(roomCode) : undefined;
    if (!room || room.consoleSocketId !== socket.id) {
      return ack(ackError("NOT_ALLOWED", "This connection owns no room."));
    }

    const delivered: PlayerId[] = [];
    for (const seat of room.setLayout(payload.target, payload.layout)) {
      // A disconnected seat gets its layout back when it rejoins (§11).
      if (!seat.connected || !seat.socketId) continue;
      io.to(seat.socketId).emit("pad:layout", {
        layout: payload.layout,
        layoutRev: seat.layoutRev,
      });
      delivered.push(seat.id);
    }
    room.touch();
    ack(ackOk({ delivered }));
  });
}
