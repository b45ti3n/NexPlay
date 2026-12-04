import {
  generateConsoleToken,
  generateRoomCode,
  generateUnique,
} from "../helpers/codeGenerator.js";
import type { TypedServer } from "../sockets/types.js";
import { Room } from "./room.js";

export class RoomManager {
  private readonly io: TypedServer;
  private readonly rooms = new Map<string, Room>();

  constructor(io: TypedServer) {
    this.io = io;
  }

  create(consoleSocketId: string) {
    const code = generateUnique(generateRoomCode, (c) => this.rooms.has(c));
    const consoleToken = generateConsoleToken();
    const room = new Room(code, consoleSocketId, this.close, consoleToken);
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  close(room: Room, reason: string | undefined) {
    room.players.forEach((p) => {
      if (!p.socketId) return;
      this.io.sockets.sockets.get(p.socketId)?.emit("room:closed", { reason });
    });
    if (room.consoleSocketId) {
      this.io.sockets.sockets
        .get(room.consoleSocketId)
        ?.emit("room:closed", { reason });
    }
    room.removeAll();
    this.rooms.delete(room.code);
  }

  closeAll() {
    for (const room of this.rooms.values()) {
      room.removeAll();
    }
    this.rooms.clear();
  }
}
