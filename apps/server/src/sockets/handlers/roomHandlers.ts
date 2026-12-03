import type { ClientToServerEvents } from "@nexplay/protocol";
import { ackError, ackOk } from "@nexplay/protocol/src/ack";
import { toAckError } from "../../errors";
import type { RoomManager } from "../../store/roomManager";
import type { TypedServer, TypedSocket } from "../types";

export function registerRoomHandlers(
  _io: TypedServer,
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  const handleRoomCreate: ClientToServerEvents["room:create"] = async (
    _,
    ack,
  ) => {
    if (socket.data.role !== "console") {
      return ack(ackError("NOT_ALLOWED"));
    }
    const room = roomManager.create(socket.id);
    socket.data.roomCode = room.code;
    ack(
      ackOk({
        code: room.code,
        consoleToken: room.consoleToken,
        state: room.toRoomState(),
      }),
    );
  };

  const handleRoomJoin: ClientToServerEvents["room:join"] = async (
    payload,
    ack,
  ) => {
    if (socket.data.role !== "pad") {
      return ack(ackError("NOT_ALLOWED"));
    }
    const room = roomManager.get(payload.code);
    if (!room) {
      return ack(ackError("ROOM_NOT_FOUND"));
    }
    try {
      const player = room.addPlayer(
        payload.nickname,
        payload.avatarId,
        payload.a11y,
        socket.id,
      );
      socket.data.playerId = player.id;
      ack(
        ackOk({
          layout: null,
          layoutRev: 0,
          playerId: player.id,
          slot: player.slot,
          state: room.toRoomState(),
          token: player.token,
        }),
      );
    } catch (e) {
      ack(toAckError(e));
    }
  };

  const handleRoomLeave: ClientToServerEvents["room:leave"] = async (
    _payload,
    _ack,
  ) => {};
  const handleRoomResume: ClientToServerEvents["room:resume"] = async (
    _payload,
    _ack,
  ) => {};
  const handleRoomClose: ClientToServerEvents["room:close"] = async (
    _payload,
    _ack,
  ) => {};

  socket.on("room:create", handleRoomCreate);
  socket.on("room:join", handleRoomJoin);
  socket.on("room:leave", handleRoomLeave);
  socket.on("room:resume", handleRoomResume);
  socket.on("room:close", handleRoomClose);
}
