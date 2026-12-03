import { Server, Socket } from "socket.io";
import { RoomManager } from "../../store/roomManager";
import { TypedServer, TypedSocket } from "../types";

export function registerRoomHandlers(io: TypedServer, socket: TypedSocket, roomManager: RoomManager) {
    socket.on("room:create", (payload, ack) => {

    })
}
