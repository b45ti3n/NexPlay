import { TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type FakeSocketServer,
  flushMicrotasks,
  roomWithConsole,
} from "../../testing/fakeSocketServer";

let server: FakeSocketServer | undefined;

afterEach(() => {
  server?.roomManager.closeAll();
  vi.useRealTimers();
});

async function setup() {
  const ctx = await roomWithConsole();
  server = ctx.server;
  return ctx;
}

describe("rtt:ping", () => {
  it("answers with the server time, even outside a room", async () => {
    vi.useFakeTimers({ now: 5_000 });
    const { server } = await setup();
    const pad = server.connect("pad");

    expect(await pad.request("rtt:ping", { t: 1 })).toEqual({
      ok: true,
      data: { st: 5_000 },
    });
  });

  it("rejects an invalid payload", async () => {
    const { consoleSocket } = await setup();

    expect(
      await consoleSocket.request("rtt:ping", { t: 1, rtt: -3 }),
    ).toMatchObject({ ok: false, error: { code: "INVALID_MESSAGE" } });
  });

  it("records the reported RTT without sending room:state", async () => {
    const { consoleSocket, room, joinPad } = await setup();
    const { pad, playerId } = await joinPad();
    const states = consoleSocket.eventsNamed("room:state").length;
    const rev = room.rev;

    await pad.request("rtt:ping", { t: 1, rtt: 40 });
    await consoleSocket.request("rtt:ping", { t: 1, rtt: 12 });

    expect(room.toLatencyReport()).toEqual({
      console: 12,
      players: [{ playerId, rtt: 40 }],
    });
    expect(room.rev).toBe(rev);
    expect(consoleSocket.eventsNamed("room:state")).toHaveLength(states);
  });
});

describe("rtt:report", () => {
  it("goes to the console only, every ping interval", async () => {
    vi.useFakeTimers();
    const { consoleSocket, joinPad } = await setup();
    const { pad, playerId } = await joinPad();
    await pad.request("rtt:ping", { t: 1, rtt: 40 });

    vi.advanceTimersByTime(TIMEOUTS.rttPingIntervalMs);
    await flushMicrotasks();

    expect(consoleSocket.eventsNamed("rtt:report")).toEqual([
      { console: null, players: [{ playerId, rtt: 40 }] },
    ]);
    expect(pad.eventsNamed("rtt:report")).toEqual([]);
  });

  it("reports null once a player stops answering or disconnects", async () => {
    vi.useFakeTimers();
    const { consoleSocket, joinPad } = await setup();
    const alex = await joinPad("Alex");
    const sam = await joinPad("Sam");
    await alex.pad.request("rtt:ping", { t: 1, rtt: 40 });
    await sam.pad.request("rtt:ping", { t: 1, rtt: 50 });

    await sam.pad.drop();
    vi.advanceTimersByTime(TIMEOUTS.rttPingIntervalMs);
    expect(consoleSocket.eventsNamed("rtt:report").at(-1)).toEqual({
      console: null,
      players: [
        { playerId: alex.playerId, rtt: 40 },
        { playerId: sam.playerId, rtt: null },
      ],
    });

    vi.advanceTimersByTime(TIMEOUTS.rttStaleMs);
    expect(consoleSocket.eventsNamed("rtt:report").at(-1)).toMatchObject({
      players: [{ rtt: null }, { rtt: null }],
    });
  });

  it("is not sent while the console is away", async () => {
    vi.useFakeTimers();
    const { server, consoleSocket } = await setup();
    await consoleSocket.drop();

    vi.advanceTimersByTime(TIMEOUTS.rttPingIntervalMs * 2);

    expect(consoleSocket.eventsNamed("rtt:report")).toEqual([]);
    expect(server.sockets.size).toBe(0);
  });
});
