import { randomInt } from "node:crypto";
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "@nexplay/protocol";
import { Room } from "./room.js";

export class RoomManager {
  private readonly rooms = new Map<string, Room>();

  create(consoleSocketId: string) {
    const code = this.generateCode();
    const consoleToken = "";
    // TODO: generate console token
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

  private generateCode(): string {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      let code = "";
      for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
        code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error("Unable to generate a unique room code");
  }
}
