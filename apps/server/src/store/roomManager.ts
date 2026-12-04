import { randomInt } from "node:crypto";
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "@nexplay/protocol";
import { Room } from "./room.js";
import { generateConsoleToken, generateRoomCode, generateUnique } from "../helpers/codeGenerator.js";

export class RoomManager {
  private readonly rooms = new Map<string, Room>();

  create(consoleSocketId: string) {
    const code = generateUnique(generateRoomCode, (c) => this.rooms.has(c));
    const consoleToken = generateConsoleToken();
    const room = new Room(
      code,
      consoleSocketId,
      (roomToClose) => {
        this.close(roomToClose);
      },
      consoleToken,
    );
    this.rooms.set(code, room);
    return room;
  }

  get(code: string): Room | undefined {
    return this.rooms.get(code);
  }

  close(room: Room) {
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
