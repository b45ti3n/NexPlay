import type { FastifyInstance } from "fastify";
import { Server } from "socket.io";
import type { RoomManager } from "../store/roomManager";
import { registerRoomHandlers } from "./handlers/roomHandlers";
import { handshakeMidleware } from "./middleware";
import type { TypedServer } from "./types";

export function initSocketServer(fastify: FastifyInstance): TypedServer {
  const io: TypedServer = new Server(fastify.server, {
    cors: {
      origin: "*",
      // TODO: change to frontend url only
    },
  });
  io.use(handshakeMidleware);
  return io;
}

export function registerSocketEvents(
  fastify: FastifyInstance,
  io: TypedServer,
  roomManager: RoomManager,
) {
  io.on("connection", (socket) => {
    fastify.log.info(`Client connected: ${socket.id}`);
    registerRoomHandlers(io, socket, roomManager);
  });
}
