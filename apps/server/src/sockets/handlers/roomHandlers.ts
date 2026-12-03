import { ackError, ackOk } from "@nexplay/protocol/src/ack";
import { RoomManager } from "../../store/roomManager";
import { TypedServer, TypedSocket } from "../types";
import { ClientToServerEvents } from "@nexplay/protocol";

export function registerRoomHandlers(io: TypedServer, socket: TypedSocket, roomManager: RoomManager) {
    const handleRoomCreate: ClientToServerEvents["room:create"] = async (payload, ack) => {
        if (socket.data.role != "console") {
            ack(ackError("NOT_ALLOWED"));
        }
        const room = roomManager.create(socket.id);
        ack(ackOk({
            code: room.code,
            consoleToken: room.consoleToken,
            state: room.toRoomState()
        }))
    };
    const handleRoomJoin: ClientToServerEvents["room:join"] = async (payload, ack) => {};
    const handleRoomLeave: ClientToServerEvents["room:leave"] = async (payload, ack) => {};
    const handleRoomResume: ClientToServerEvents["room:resume"] = async (payload, ack) => {};
    const handleRoomClose: ClientToServerEvents["room:close"] = async (payload, ack) => {};

    socket.on("room:create", handleRoomCreate);
    socket.on("room:join", handleRoomJoin);
    socket.on("room:leave", handleRoomLeave);
    socket.on("room:resume", handleRoomResume);
    socket.on("room:close", handleRoomClose);
}
