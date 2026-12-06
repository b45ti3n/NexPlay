import { TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  a11y,
  FakeSocketServer,
  flushMicrotasks,
} from "../testing/fakeSocketServer";
import { RoomManager } from "./roomManager";

afterEach(() => vi.useRealTimers());

describe("RoomManager", () => {
  it("creates and retrieves a room", () => {
    const manager = new RoomManager({} as never);

    const room = manager.create("console-socket");

    expect(room.consoleSocketId).toBe("console-socket");
    expect(manager.get(room.code)).toBe(room);
    manager.closeAll();
  });

  it("returns undefined for an unknown room code", () => {
    const manager = new RoomManager({} as never);

    expect(manager.get("XXXXX")).toBeUndefined();
  });

  it("broadcasts one room:state per tick, after the current code", async () => {
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");
    const room = server.roomManager.create(consoleSocket.id);
    consoleSocket.join(room.code);

    room.addPlayer("A", "avatar-01", a11y, "s1");
    room.addPlayer("B", "avatar-01", a11y, "s2");
    expect(consoleSocket.eventsNamed("room:state")).toHaveLength(0);

    await flushMicrotasks();
    const states = consoleSocket.eventsNamed("room:state");
    expect(states).toHaveLength(1);
    expect(states[0]).toMatchObject({ rev: 2, players: [{}, {}] });
    server.roomManager.closeAll();
  });

  it("closes a room: room:closed to every client, then disconnects them", async () => {
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");
    const pad = server.connect("pad");
    const room = server.roomManager.create(consoleSocket.id);
    consoleSocket.join(room.code);
    pad.join(room.code);

    server.roomManager.close(room, "closed for test");

    expect(server.roomManager.get(room.code)).toBeUndefined();
    for (const socket of [consoleSocket, pad]) {
      expect(socket.eventsNamed("room:closed")).toEqual([
        { reason: "closed for test" },
      ]);
      expect(socket.connected).toBe(false);
    }
  });

  it("closes an idle room from its timer without crashing (unbound close)", async () => {
    vi.useFakeTimers();
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");
    const room = server.roomManager.create(consoleSocket.id);
    consoleSocket.join(room.code);

    vi.advanceTimersByTime(TIMEOUTS.idleTimeoutMs);

    expect(server.roomManager.get(room.code)).toBeUndefined();
    expect(consoleSocket.eventsNamed("room:closed")).toEqual([
      { reason: "Room had no activity for too long" },
    ]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not broadcast state for a room closed in the same tick", async () => {
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");
    const room = server.roomManager.create(consoleSocket.id);
    consoleSocket.join(room.code);

    room.addPlayer("A", "avatar-01", a11y, "s1");
    server.roomManager.close(room, undefined);
    await flushMicrotasks();

    expect(consoleSocket.eventsNamed("room:state")).toHaveLength(0);
    expect(consoleSocket.eventsNamed("room:closed")).toEqual([{}]);
  });
});
