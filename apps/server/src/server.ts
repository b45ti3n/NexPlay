import { randomBytes, randomInt } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import {
  type Ack,
  type ClientRole,
  type ClientToServerEvents,
  EmptyPayloadSchema,
  type ErrorCode,
  HandshakeAuthSchema,
  LIMITS,
  NicknameSchema,
  type PlayerId,
  PlayerIdSchema,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  type RoomCode,
  RoomCodeSchema,
  type RoomJoinAckData,
  type RoomJoinPayload,
  RoomJoinPayloadSchema,
  RoomResumePayloadSchema,
  type RoomState,
  type SecretToken,
  SecretTokenSchema,
  type ServerToClientEvents,
  type Slot,
  TIMEOUTS,
} from "@nexplay/protocol";
import { Server as SocketServer } from "socket.io";

type SocketData = {
  role: ClientRole;
  roomCode?: RoomCode;
  playerId?: PlayerId;
};

type PlayerSeat = {
  id: PlayerId;
  slot: Slot;
  nickname: string;
  avatarId: RoomJoinPayload["avatarId"];
  a11y: RoomJoinPayload["a11y"];
  token: SecretToken;
  socketId: string | null;
  graceTimer?: ReturnType<typeof setTimeout>;
};

type Room = {
  code: RoomCode;
  consoleToken: SecretToken;
  consoleSocketId: string | null;
  consoleTimer?: ReturnType<typeof setTimeout>;
  idleTimer?: ReturnType<typeof setTimeout>;
  rev: number;
  hostId: PlayerId | null;
  players: PlayerSeat[];
};

type ServerOptions = {
  idleTimeoutMs?: number;
  consoleGraceMs?: number;
  playerGraceMs?: number;
};

const PLAYER_SLOTS: Slot[] = [0, 1, 2, 3];

function randomToken(): SecretToken {
  return SecretTokenSchema.parse(randomBytes(16).toString("hex"));
}

function createRoomCode(rooms: Map<RoomCode, Room>): RoomCode {
  let code: RoomCode;
  do {
    let value = "";
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      value += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
    }
    code = RoomCodeSchema.parse(value);
  } while (rooms.has(code));
  return code;
}

function createPlayerId(): PlayerId {
  return PlayerIdSchema.parse(`p_${randomBytes(5).toString("hex")}`);
}

function acknowledgeError<T>(
  ack: (response: Ack<T>) => void,
  code: ErrorCode,
  message: string,
) {
  ack({ ok: false, error: { code, message } });
}

function roomState(room: Room): RoomState {
  return {
    rev: room.rev,
    code: room.code,
    phase: "lobby",
    hostId: room.hostId,
    selectedGameId: null,
    game: null,
    players: room.players.map((player) => ({
      id: player.id,
      slot: player.slot,
      nickname: player.nickname,
      avatarId: player.avatarId,
      connected: player.socketId !== null,
      isHost: player.id === room.hostId,
      a11y: player.a11y,
    })),
    results: null,
    notice: null,
  };
}

export function createNexPlayServer(options: ServerOptions = {}) {
  const httpServer = createHttpServer();
  const io = new SocketServer<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(httpServer, {
    transports: ["websocket"],
    maxHttpBufferSize: LIMITS.maxPayloadBytes,
  });
  const rooms = new Map<RoomCode, Room>();
  const idleTimeoutMs = options.idleTimeoutMs ?? TIMEOUTS.idleTimeoutMs;
  const consoleGraceMs = options.consoleGraceMs ?? TIMEOUTS.consoleGraceMs;
  const playerGraceMs = options.playerGraceMs ?? TIMEOUTS.playerGraceMs;

  function publish(room: Room) {
    room.rev += 1;
    const state = roomState(room);
    io.to(room.code).emit("room:state", state);
    return state;
  }

  function refreshIdleTimer(room: Room) {
    clearTimeout(room.idleTimer);
    room.idleTimer = setTimeout(() => closeRoom(room), idleTimeoutMs);
    room.idleTimer.unref();
  }

  function closeRoom(room: Room) {
    if (!rooms.has(room.code)) return;
    clearTimeout(room.idleTimer);
    clearTimeout(room.consoleTimer);
    for (const player of room.players) clearTimeout(player.graceTimer);
    rooms.delete(room.code);
    io.to(room.code).emit("room:closed", {
      reason: "This room is no longer available.",
    });
    io.in(room.code).disconnectSockets(true);
  }

  io.use((socket, next) => {
    const auth = HandshakeAuthSchema.safeParse(socket.handshake.auth);
    if (!auth.success) {
      next(new Error("VERSION_MISMATCH"));
      return;
    }
    socket.data.role = auth.data.role;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("room:create", (rawPayload, ack) => {
      if (socket.data.role !== "console") {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Only the console can create a room.",
        );
        return;
      }
      if (!EmptyPayloadSchema.safeParse(rawPayload).success) {
        acknowledgeError(
          ack,
          "INVALID_MESSAGE",
          "Invalid room creation request.",
        );
        return;
      }
      if (socket.data.roomCode) {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "This console already owns a room.",
        );
        return;
      }

      const room: Room = {
        code: createRoomCode(rooms),
        consoleToken: randomToken(),
        consoleSocketId: socket.id,
        rev: 0,
        hostId: null,
        players: [],
      };
      rooms.set(room.code, room);
      socket.data.roomCode = room.code;
      socket.join(room.code);
      refreshIdleTimer(room);
      ack({
        ok: true,
        data: {
          code: room.code,
          consoleToken: room.consoleToken,
          state: roomState(room),
        },
      });
    });

    socket.on("room:resume", (rawPayload, ack) => {
      if (socket.data.role !== "console") {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Only the console can resume a room.",
        );
        return;
      }
      const parsed = RoomResumePayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        acknowledgeError(
          ack,
          "INVALID_MESSAGE",
          "Invalid room resume request.",
        );
        return;
      }
      const room = rooms.get(parsed.data.code);
      if (!room) {
        acknowledgeError(
          ack,
          "ROOM_NOT_FOUND",
          "This room could not be found.",
        );
        return;
      }
      if (room.consoleToken !== parsed.data.consoleToken) {
        acknowledgeError(
          ack,
          "UNKNOWN_TOKEN",
          "The console session has expired.",
        );
        return;
      }
      if (socket.data.roomCode && socket.data.roomCode !== room.code) {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "This console is already connected to another room.",
        );
        return;
      }

      clearTimeout(room.consoleTimer);
      if (room.consoleSocketId && room.consoleSocketId !== socket.id) {
        io.sockets.sockets.get(room.consoleSocketId)?.disconnect(true);
      }
      room.consoleSocketId = socket.id;
      socket.data.roomCode = room.code;
      socket.join(room.code);
      refreshIdleTimer(room);
      ack({ ok: true, data: { state: roomState(room) } });
    });

    socket.on("room:close", (rawPayload, ack) => {
      if (socket.data.role !== "console") {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Only the console can close its room.",
        );
        return;
      }
      if (!EmptyPayloadSchema.safeParse(rawPayload).success) {
        acknowledgeError(ack, "INVALID_MESSAGE", "Invalid room close request.");
        return;
      }
      const room = socket.data.roomCode
        ? rooms.get(socket.data.roomCode)
        : undefined;
      if (!room || room.consoleSocketId !== socket.id) {
        acknowledgeError(
          ack,
          "ROOM_NOT_FOUND",
          "This room could not be found.",
        );
        return;
      }
      ack({ ok: true, data: {} });
      closeRoom(room);
    });

    socket.on("room:join", (rawPayload, ack) => {
      if (socket.data.role !== "pad") {
        acknowledgeError(ack, "NOT_ALLOWED", "Only a phone can join a room.");
        return;
      }
      const parsed = RoomJoinPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        acknowledgeError(
          ack,
          "INVALID_MESSAGE",
          "Check the room code and player details.",
        );
        return;
      }
      const room = rooms.get(parsed.data.code);
      if (!room) {
        acknowledgeError(
          ack,
          "ROOM_NOT_FOUND",
          "Room not found. Check the code and try again.",
        );
        return;
      }
      if (socket.data.roomCode && socket.data.roomCode !== room.code) {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Leave your current room before joining another.",
        );
        return;
      }

      let player = parsed.data.token
        ? room.players.find((seat) => seat.token === parsed.data.token)
        : undefined;
      if (parsed.data.token && !player) {
        acknowledgeError(
          ack,
          "UNKNOWN_TOKEN",
          "Your saved player session has expired.",
        );
        return;
      }
      if (
        socket.data.playerId &&
        (!player || socket.data.playerId !== player.id)
      ) {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Leave your current player seat before joining again.",
        );
        return;
      }
      const nickname = NicknameSchema.safeParse(parsed.data.nickname);
      if (!nickname.success) {
        acknowledgeError(
          ack,
          "NICKNAME_INVALID",
          "Use 1–16 letters, numbers, spaces, _ or -.",
        );
        return;
      }
      const duplicateName = room.players.some(
        (seat) =>
          seat.id !== player?.id &&
          seat.nickname.toLocaleLowerCase() ===
            nickname.data.toLocaleLowerCase(),
      );
      if (duplicateName) {
        acknowledgeError(
          ack,
          "NICKNAME_TAKEN",
          "That nickname is already in this room.",
        );
        return;
      }

      if (!player) {
        const occupiedSlots = new Set(room.players.map((seat) => seat.slot));
        const slot = PLAYER_SLOTS.find(
          (candidate) => !occupiedSlots.has(candidate),
        );
        if (slot === undefined || room.players.length >= LIMITS.maxPlayers) {
          acknowledgeError(
            ack,
            "ROOM_FULL",
            "This room already has four players.",
          );
          return;
        }
        player = {
          id: createPlayerId(),
          slot,
          nickname: nickname.data,
          avatarId: parsed.data.avatarId,
          a11y: parsed.data.a11y,
          token: randomToken(),
          socketId: null,
        };
        room.players.push(player);
        if (!room.hostId) room.hostId = player.id;
      }

      clearTimeout(player.graceTimer);
      if (player.socketId && player.socketId !== socket.id) {
        io.sockets.sockets.get(player.socketId)?.disconnect(true);
      }
      player.nickname = nickname.data;
      player.avatarId = parsed.data.avatarId;
      player.a11y = parsed.data.a11y;
      player.socketId = socket.id;
      socket.data.roomCode = room.code;
      socket.data.playerId = player.id;
      socket.join(room.code);
      refreshIdleTimer(room);

      const state = publish(room);
      const response: RoomJoinAckData = {
        playerId: player.id,
        token: player.token,
        slot: player.slot,
        state,
        layout: null,
        layoutRev: 0,
      };
      ack({ ok: true, data: response });
    });

    socket.on("room:leave", (rawPayload, ack) => {
      if (socket.data.role !== "pad") {
        acknowledgeError(
          ack,
          "NOT_ALLOWED",
          "Only a joined phone can leave a room.",
        );
        return;
      }
      if (!EmptyPayloadSchema.safeParse(rawPayload).success) {
        acknowledgeError(ack, "INVALID_MESSAGE", "Invalid room leave request.");
        return;
      }
      const room = socket.data.roomCode
        ? rooms.get(socket.data.roomCode)
        : undefined;
      const player = room?.players.find(
        (seat) => seat.id === socket.data.playerId,
      );
      if (!room || !player || player.socketId !== socket.id) {
        acknowledgeError(
          ack,
          "ROOM_NOT_FOUND",
          "You are not in an active room.",
        );
        return;
      }

      clearTimeout(player.graceTimer);
      room.players = room.players.filter((seat) => seat !== player);
      if (room.hostId === player.id) room.hostId = room.players[0]?.id ?? null;
      socket.leave(room.code);
      socket.data.roomCode = undefined;
      socket.data.playerId = undefined;
      refreshIdleTimer(room);
      ack({ ok: true, data: {} });
      publish(room);
    });

    socket.on("disconnect", () => {
      const room = socket.data.roomCode
        ? rooms.get(socket.data.roomCode)
        : undefined;
      if (!room) return;

      if (
        socket.data.role === "console" &&
        room.consoleSocketId === socket.id
      ) {
        room.consoleSocketId = null;
        clearTimeout(room.consoleTimer);
        room.consoleTimer = setTimeout(() => closeRoom(room), consoleGraceMs);
        room.consoleTimer.unref();
        publish(room);
        return;
      }

      const player = room.players.find(
        (seat) =>
          seat.id === socket.data.playerId && seat.socketId === socket.id,
      );
      if (!player) return;
      player.socketId = null;
      clearTimeout(player.graceTimer);
      player.graceTimer = setTimeout(() => {
        if (!rooms.has(room.code) || player.socketId !== null) return;
        room.players = room.players.filter((seat) => seat !== player);
        if (room.hostId === player.id)
          room.hostId = room.players[0]?.id ?? null;
        publish(room);
      }, playerGraceMs);
      player.graceTimer.unref();
      publish(room);
    });
  });

  return { httpServer, io };
}
