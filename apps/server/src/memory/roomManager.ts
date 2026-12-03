import { Room } from "./room.js";

export class RoomManager {
  private readonly rooms = new Map<string, Room>();

  create(consoleSocketId: string) {
    const code = "";
    // TODO: generate room code
    const room = new Room(code, consoleSocketId, this.close);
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
}
