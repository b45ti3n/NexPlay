import type { RoomCode } from "@nexplay/protocol";
import {
  generateConsoleToken,
  generateRoomCode,
  generateUnique,
} from "../helpers/codeGenerator";
import type { TypedServer } from "../sockets/types";
import { Room } from "./room";

export class RoomManager {
  private readonly io: TypedServer;
  private readonly rooms = new Map<RoomCode, Room>();
  private readonly pendingBroadcasts = new Set<Room>();

  constructor(io: TypedServer) {
    this.io = io;
  }

  create(consoleSocketId: string): Room {
    const code = generateUnique(generateRoomCode, (c) => this.rooms.has(c));
    const room = new Room(code, consoleSocketId, generateConsoleToken(), {
      onChange: this.scheduleBroadcast,
      onCloseRequest: this.close,
      onLatencyReport: this.sendLatencyReport,
    });
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  private scheduleBroadcast = (room: Room) => {
    if (this.pendingBroadcasts.has(room)) return;
    this.pendingBroadcasts.add(room);
    queueMicrotask(() => {
      this.pendingBroadcasts.delete(room);
      if (this.rooms.get(room.code) !== room) return;
      this.io.to(room.code).emit("room:state", room.toRoomState());
    });
  };

  /** Per-player latency goes to the console only (§10). */
  private sendLatencyReport = (room: Room) => {
    if (this.rooms.get(room.code) !== room || !room.consoleConnected) return;
    this.io.to(room.consoleSocketId).emit("rtt:report", room.toLatencyReport());
  };

  close = (room: Room, reason: string | undefined) => {
    if (this.rooms.get(room.code) !== room) return;
    this.rooms.delete(room.code);
    room.removeAll();
    this.io
      .to(room.code)
      .emit("room:closed", reason === undefined ? {} : { reason });
    this.io.in(room.code).disconnectSockets(true);
  };

  closeAll() {
    for (const room of this.rooms.values()) {
      room.removeAll();
    }
    this.rooms.clear();
  }
}
