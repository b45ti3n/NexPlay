import { LIMITS } from "@nexplay/protocol";
import type { FastifyInstance } from "fastify";
import { Server } from "socket.io";
import type { RoomManager } from "../store/roomManager.js";
import { registerGameHandlers } from "./handlers/gamehandlers.js";
import { registerHostHandlers } from "./handlers/hostHandlers.js";
import { registerInputHandlers } from "./handlers/inputhandlers.js";
import { registerLatencyHandlers } from "./handlers/latencyHandlers.js";
import { registerPadHandlers } from "./handlers/padHandlers.js";
import { registerRoomHandlers } from "./handlers/roomHandlers.js";
import { registerSystemHandlers } from "./handlers/systemHandlers.js";
import { handshakeMiddleware } from "./middleware.js";
import type { TypedServer } from "./types.js";

export function initSocketServer(fastify: FastifyInstance): TypedServer {
  const io: TypedServer = new Server(fastify.server, {
    cors: {
      origin: process.env.FRONTEND_URL,
    },
    transports: ["websocket"],
    maxHttpBufferSize: LIMITS.maxPayloadBytes,
  });
  io.use(handshakeMiddleware);
  return io;
}

export function registerSocketEvents(
  fastify: FastifyInstance,
  io: TypedServer,
  roomManager: RoomManager,
) {
  io.on("connection", (socket) => {
    fastify.log.info(`Client connected: ${socket.id}`);
    registerSystemHandlers(socket, roomManager);
    registerRoomHandlers(io, socket, roomManager);
    registerLatencyHandlers(socket, roomManager);
    registerPadHandlers(io, socket, roomManager);
    registerInputHandlers(io, socket, roomManager);
    registerHostHandlers(socket, roomManager);
    registerGameHandlers(socket, roomManager);
  });
}
