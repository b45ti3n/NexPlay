import { ackError, ackOk, DEFAULT_ERROR_MESSAGES } from "@nexplay/protocol";
import type { PlayerSeat } from "../../store/room";
import type { RoomManager } from "../../store/roomManager";
import type { TypedServer, TypedSocket } from "../types";
import { onRequest } from "../validate";

export function registerRoomHandlers(
  io: TypedServer,
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  const replaceSocket = (socketId: string | null) => {
    if (!socketId) return;
    const previous = io.sockets.sockets.get(socketId);
    if (!previous) return;
    previous.emit("error", {
      code: "REPLACED",
      message: DEFAULT_ERROR_MESSAGES.REPLACED,
    });
    previous.disconnect(true);
  };

  onRequest(socket, "room:create", (_payload, ack) => {
    if (socket.data.role !== "console") return ack(ackError("NOT_ALLOWED"));
    if (socket.data.roomCode) {
      return ack(
        ackError("NOT_ALLOWED", "This connection already owns a room."),
      );
    }
    const room = roomManager.create(socket.id);
    socket.data.roomCode = room.code;
    socket.join(room.code);
    ack(
      ackOk({
        code: room.code,
        consoleToken: room.consoleToken,
        state: room.toRoomState(),
      }),
    );
  });

  onRequest(socket, "room:resume", (payload, ack) => {
    if (socket.data.role !== "console") return ack(ackError("NOT_ALLOWED"));
    if (socket.data.roomCode && socket.data.roomCode !== payload.code) {
      return ack(
        ackError("NOT_ALLOWED", "This connection already owns another room."),
      );
    }
    const room = roomManager.get(payload.code);
    if (!room) return ack(ackError("ROOM_NOT_FOUND"));

    const replacedSocketId = room.reconnectConsole(
      payload.consoleToken,
      socket.id,
    );
    socket.data.roomCode = room.code;
    socket.join(room.code);
    room.touch();
    ack(ackOk({ state: room.toRoomState() }));
    replaceSocket(replacedSocketId);
  });

  onRequest(socket, "room:close", (_payload, ack) => {
    if (socket.data.role !== "console") return ack(ackError("NOT_ALLOWED"));
    const { roomCode } = socket.data;
    if (!roomCode) {
      return ack(ackError("NOT_ALLOWED", "This connection owns no room."));
    }
    const room = roomManager.get(roomCode);
    if (!room) return ack(ackError("ROOM_NOT_FOUND"));
    if (room.consoleSocketId !== socket.id) return ack(ackError("NOT_ALLOWED"));

    ack(ackOk({}));
    roomManager.close(room, "The console closed the room.");
  });

  onRequest(socket, "room:join", (payload, ack) => {
    if (socket.data.role !== "pad") return ack(ackError("NOT_ALLOWED"));
    if (socket.data.roomCode) {
      return ack(
        ackError("NOT_ALLOWED", "This connection already has a seat."),
      );
    }
    const room = roomManager.get(payload.code);
    if (!room) return ack(ackError("ROOM_NOT_FOUND"));

    let player: PlayerSeat;
    let replacedSocketId: string | null = null;
    if (payload.token) {
      ({ player, replacedSocketId } = room.reconnectPlayer(
        payload.token,
        socket.id,
      ));
    } else {
      player = room.addPlayer(
        payload.nickname,
        payload.avatarId,
        payload.a11y,
        socket.id,
      );
    }
    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    socket.join(room.code);
    room.touch();
    ack(
      ackOk({
        playerId: player.id,
        token: player.token,
        slot: player.slot,
        state: room.toRoomState(),
        layout: player.layout,
        layoutRev: player.layoutRev,
      }),
    );
    // §11.3: a reclaimed seat also gets its current layout as an event.
    if (payload.token && player.layout) {
      socket.emit("pad:layout", {
        layout: player.layout,
        layoutRev: player.layoutRev,
      });
    }
    replaceSocket(replacedSocketId);
  });

  onRequest(socket, "room:leave", (_payload, ack) => {
    if (socket.data.role !== "pad") return ack(ackError("NOT_ALLOWED"));
    const { roomCode, playerId } = socket.data;
    if (!roomCode || !playerId) {
      return ack(ackError("NOT_ALLOWED", "This connection has no seat."));
    }
    roomManager.get(roomCode)?.removePlayer(playerId);
    socket.leave(roomCode);
    socket.data.roomCode = undefined;
    socket.data.playerId = undefined;
    ack(ackOk({}));
  });
}
