import { FastifyInstance } from "fastify";
import { handshakeMidleware } from "./middleware";
import { RoomManager } from "../store/roomManager";
import { registerRoomHandlers } from "./handlers/roomHandlers";
import { TypedServer } from "./types";
import { Server } from "socket.io";

export function initSocketServer(fastify: FastifyInstance): TypedServer {
    const io: TypedServer = new Server(fastify.server, {
        cors: {
            origin: "*"
            // TODO: change to frontend url only
        }
    });
    io.use(handshakeMidleware);
    return io;
}

export function registerSocketEvents(fastify: FastifyInstance, io: TypedServer, roomManager: RoomManager) {
    io.on("connection", (socket) => {
        fastify.log.info(`Client connected: ${socket.id}`);
        registerRoomHandlers(io, socket, roomManager);
    });
    
}
