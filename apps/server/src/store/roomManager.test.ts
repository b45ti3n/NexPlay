import { describe, expect, it, vi } from "vitest";
import { RoomManager } from "./roomManager.js";

function makeIo() {
  const sockets = new Map<string, { emit: ReturnType<typeof vi.fn> }>();
  const socket = { emit: vi.fn() };
  sockets.set("console-socket", socket);
  sockets.set("player-socket", socket);
  const io = { sockets: { sockets } };
  return { io, socket };
}

describe("RoomManager", () => {
  it("creates and retrieves a room", () => {
    const manager = new RoomManager({} as never);

    const room = manager.create("console-socket");

    expect(room.consoleSocketId).toBe("console-socket");
    expect(manager.get(room.code)).toBe(room);
  });

  it("returns undefined for an unknown room code", () => {
    const manager = new RoomManager({} as never);

    expect(manager.get("XXXXX")).toBeUndefined();
  });

  it("closes a room by clearing its state and removing it from lookup", () => {
    vi.useFakeTimers();
    const { io, socket } = makeIo();
    const manager = new RoomManager(io as never);
    const room = manager.create("console-socket");
    room.players.set("p_ab", {
      id: "p_ab",
      slot: 0,
      nickname: "Alex",
      avatarId: "avatar-01",
      connected: true,
      a11y: { largeText: false, reduceFlashing: false, noVibration: false },
      token: "player-token",
      socketId: "player-socket",
      timeout: setTimeout(() => {}, 20_000),
    });

    manager.close(room, "closed for test");

    expect(manager.get(room.code)).toBeUndefined();
    expect(room.players.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(socket.emit).toHaveBeenCalledWith("room:closed", {
      reason: "closed for test",
    });
    vi.useRealTimers();
  });
});
