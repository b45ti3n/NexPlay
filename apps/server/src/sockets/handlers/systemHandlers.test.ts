import { TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FakeSocketServer,
  flushMicrotasks,
  joinPayload,
} from "../../testing/fakeSocketServer";

afterEach(() => vi.useRealTimers());

async function setup() {
  const server = new FakeSocketServer();
  const consoleSocket = server.connect("console");
  const created = (await consoleSocket.request("room:create", {})) as {
    data: { code: string; consoleToken: string };
  };
  const room = server.roomManager.get(created.data.code);
  if (!room) throw new Error("room not created");
  return {
    server,
    consoleSocket,
    room,
    consoleToken: created.data.consoleToken,
  };
}

describe("disconnect", () => {
  it("marks a pad disconnected, then frees its seat after the grace period", async () => {
    vi.useFakeTimers();
    const { server, consoleSocket, room } = await setup();
    const pad = server.connect("pad");
    await pad.request("room:join", joinPayload(room.code));

    await pad.drop();
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      players: [{ connected: false }],
    });

    vi.advanceTimersByTime(TIMEOUTS.playerGraceMs);
    await flushMicrotasks();
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      players: [],
      hostId: null,
    });
    server.roomManager.closeAll();
  });

  it("closes the room when the console stays away for the grace period", async () => {
    vi.useFakeTimers();
    const { server, consoleSocket, room } = await setup();
    const pad = server.connect("pad");
    await pad.request("room:join", joinPayload(room.code));

    await consoleSocket.drop();
    expect(server.roomManager.get(room.code)).toBe(room);

    vi.advanceTimersByTime(TIMEOUTS.consoleGraceMs);
    expect(server.roomManager.get(room.code)).toBeUndefined();
    expect(pad.eventsNamed("room:closed")).toEqual([
      { reason: "Console disconnected for too long" },
    ]);
    expect(pad.connected).toBe(false);
  });

  it("keeps the room when the console resumes within the grace period", async () => {
    vi.useFakeTimers();
    const { server, consoleSocket, room, consoleToken } = await setup();

    await consoleSocket.drop();
    const reloaded = server.connect("console");
    await reloaded.request("room:resume", { code: room.code, consoleToken });
    vi.advanceTimersByTime(TIMEOUTS.consoleGraceMs);

    expect(server.roomManager.get(room.code)).toBe(room);
    server.roomManager.closeAll();
  });
});

describe("activity", () => {
  it("any message from a room client restarts the idle timer", async () => {
    vi.useFakeTimers();
    const { server, consoleSocket, room } = await setup();

    vi.advanceTimersByTime(TIMEOUTS.idleTimeoutMs - 1);
    await consoleSocket.send("rtt:ping", { t: 0 });
    vi.advanceTimersByTime(TIMEOUTS.idleTimeoutMs - 1);
    expect(server.roomManager.get(room.code)).toBe(room);

    vi.advanceTimersByTime(1);
    expect(server.roomManager.get(room.code)).toBeUndefined();
  });
});
