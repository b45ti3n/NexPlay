import type { ClientToServerEvents } from "@nexplay/protocol";
import { ackError, ackOk } from "@nexplay/protocol/src/ack.js";
import { toAckError } from "../../errors.js";
import type { PlayerSeat } from "../../store/room.js";
import type { RoomManager } from "../../store/roomManager.js";
import type { TypedServer, TypedSocket } from "../types.js";

export function registerRoomHandlers(
  _io: TypedServer,
  socket: TypedSocket,
  roomManager: RoomManager,
) {
  const handleRoomCreate: ClientToServerEvents["room:create"] = async (
    _payload,
    _ack,
  ) => {
    if (socket.data.role !== "console") {
      return _ack(ackError("NOT_ALLOWED"));
    }
    const room = roomManager.create(socket.id);
    socket.data.roomCode = room.code;
    _ack(
      ackOk({
        code: room.code,
        consoleToken: room.consoleToken,
        state: room.toRoomState(),
      }),
    );
  };

  const handleRoomJoin: ClientToServerEvents["room:join"] = async (
    _payload,
    _ack,
  ) => {
    if (socket.data.role !== "pad") {
      return _ack(ackError("NOT_ALLOWED"));
    }
    const room = roomManager.get(_payload.code);
    if (!room) {
      return _ack(ackError("ROOM_NOT_FOUND"));
    }
    let player: PlayerSeat;
    try {
      if (_payload.token) {
        player = room.reconnectPlayer(_payload.token, socket.id);
      } else {
        player = room.addPlayer(
          _payload.nickname,
          _payload.avatarId,
          _payload.a11y,
          socket.id,
        );
      }
    } catch (e) {
      return _ack(toAckError(e));
    }
    socket.data.roomCode = room.code;
    socket.data.playerId = player.id;
    _ack(
      ackOk({
        layout: null,
        layoutRev: 0,
        playerId: player.id,
        slot: player.slot,
        state: room.toRoomState(),
        token: player.token,
      }),
    );
  };

  const handleRoomLeave: ClientToServerEvents["room:leave"] = async (
    _payload,
    _ack,
  ) => {
    if (socket.data.role !== "pad") {
      return _ack(ackError("NOT_ALLOWED"));
    }
    if (!socket.data.roomCode || !socket.data.playerId) {
      return _ack(ackError("INVALID_MESSAGE"));
    }
    const room = roomManager.get(socket.data.roomCode);
    room?.removePlayer(socket.data.playerId);
    _ack(ackOk({}));
  };

  const handleRoomResume: ClientToServerEvents["room:resume"] = async (
    _payload,
    _ack,
  ) => {
    if (socket.data.role !== "console") {
      return _ack(ackError("NOT_ALLOWED"));
    }
    const room = roomManager.get(_payload.code);
    if (!room) {
      return _ack(ackError("ROOM_NOT_FOUND"));
    }
    try {
      room.reconnectConsole(_payload.consoleToken, socket.id);
    } catch (e) {
      return _ack(toAckError(e));
    }
    _ack(
      ackOk({
        state: room.toRoomState(),
      }),
    );
  };

  const handleRoomClose: ClientToServerEvents["room:close"] = async (
    _payload,
    _ack,
  ) => {
    if (socket.data.role !== "console") {
      return _ack(ackError("NOT_ALLOWED"));
    }
    if (!socket.data.roomCode) {
      return _ack(ackError("INVALID_MESSAGE"));
    }
    const room = roomManager.get(socket.data.roomCode);
    if (!room) {
      return _ack(ackError("ROOM_NOT_FOUND"));
    }
    roomManager.close(room, undefined);
    _ack(ackOk({}));
  };

  socket.on("room:create", handleRoomCreate);
  socket.on("room:join", handleRoomJoin);
  socket.on("room:leave", handleRoomLeave);
  socket.on("room:resume", handleRoomResume);
  socket.on("room:close", handleRoomClose);
}
