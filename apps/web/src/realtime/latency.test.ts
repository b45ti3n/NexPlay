import { TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyLatencyReport,
  estimateInputLatency,
  LatencyMonitor,
  MISSED_PONGS_BEFORE_STALE,
  ROLLING_WINDOW,
} from "./latency";
import { ack, FakeClientSocket, flush } from "./testing/fakeClientSocket";

afterEach(() => vi.useRealTimers());

/** A connected socket whose server answers pings after `delayMs`. */
function connected(delayMs = 0) {
  const socket = new FakeClientSocket();
  socket.respond(
    "rtt:ping",
    () =>
      new Promise((resolve) =>
        setTimeout(() => resolve(ack({ st: 0 })), delayMs),
      ),
  );
  socket.serverConnect();
  const monitor = new LatencyMonitor();
  monitor.attach(socket as never);
  return { socket, monitor };
}

async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await flush();
}

describe("LatencyMonitor", () => {
  it("pings on connect, then every interval, and measures the RTT", async () => {
    vi.useFakeTimers({ now: 1_000 });
    const { socket, monitor } = connected(30);

    expect(socket.requests("rtt:ping")).toEqual([{ t: 1_000 }]);
    expect(monitor.store.get().status).toBe("measuring");

    await advance(30);
    expect(monitor.store.get()).toEqual({
      rtt: 30,
      average: 30,
      missed: 0,
      status: "ok",
    });

    await advance(TIMEOUTS.rttPingIntervalMs - 30);
    // The next ping reports the RTT measured on the previous one.
    expect(socket.requests("rtt:ping").at(-1)).toEqual({
      t: 1_000 + TIMEOUTS.rttPingIntervalMs,
      rtt: 30,
    });
    monitor.stop();
  });

  it("keeps a rolling average of the last samples", async () => {
    vi.useFakeTimers();
    const { monitor } = connected(10);

    await advance(TIMEOUTS.rttPingIntervalMs * (ROLLING_WINDOW + 3));

    expect(monitor.store.get()).toMatchObject({ rtt: 10, average: 10 });
    monitor.stop();
  });

  it("never sends a ping while one is in flight", async () => {
    vi.useFakeTimers();
    const socket = new FakeClientSocket();
    socket.respond("rtt:ping", () => new Promise(() => {}));
    socket.serverConnect();
    const monitor = new LatencyMonitor();
    monitor.attach(socket as never);

    await advance(TIMEOUTS.rttPingTimeoutMs - 1);
    expect(socket.requests("rtt:ping")).toHaveLength(1);
    // Timed out before the next tick: one ping per interval, no more.
    await advance(TIMEOUTS.rttPingIntervalMs * 2);
    expect(socket.requests("rtt:ping")).toHaveLength(3);
    monitor.stop();
  });

  it("marks the RTT stale after missed pongs, and ignores late pongs", async () => {
    vi.useFakeTimers();
    const { socket, monitor } = connected(TIMEOUTS.rttPingTimeoutMs + 500);

    await advance(TIMEOUTS.rttPingTimeoutMs);
    expect(monitor.store.get()).toMatchObject({
      missed: 1,
      status: "measuring",
    });

    await advance(TIMEOUTS.rttPingIntervalMs * (MISSED_PONGS_BEFORE_STALE - 1));
    expect(monitor.store.get()).toMatchObject({
      rtt: null,
      missed: MISSED_PONGS_BEFORE_STALE,
      status: "stale",
    });
    // A stale RTT is never reported to the server.
    expect(
      socket.requests("rtt:ping").every((p) => !("rtt" in (p as object))),
    ).toBe(true);
    monitor.stop();
  });

  it("recovers once pongs come back", async () => {
    vi.useFakeTimers();
    const socket = new FakeClientSocket();
    socket.serverConnect();
    const monitor = new LatencyMonitor();
    monitor.attach(socket as never);
    await advance(TIMEOUTS.rttPingIntervalMs * MISSED_PONGS_BEFORE_STALE);
    expect(monitor.store.get().status).toBe("stale");

    socket.respond("rtt:ping", () => ack({ st: 0 }));
    await advance(TIMEOUTS.rttPingIntervalMs);

    expect(monitor.store.get()).toMatchObject({ status: "ok", missed: 0 });
    monitor.stop();
  });

  it("stops on disconnect and starts again on reconnection", async () => {
    vi.useFakeTimers();
    const { socket, monitor } = connected(10);
    await advance(10);

    socket.drop();
    expect(monitor.store.get().status).toBe("offline");
    const sent = socket.requests("rtt:ping").length;
    await advance(TIMEOUTS.rttPingIntervalMs * 3);
    expect(socket.requests("rtt:ping")).toHaveLength(sent);

    socket.serverConnect();
    expect(socket.requests("rtt:ping")).toHaveLength(sent + 1);
    monitor.stop();
  });

  it("ignores a pong that arrives after stop()", async () => {
    vi.useFakeTimers();
    const { monitor } = connected(50);

    monitor.stop();
    await advance(50);

    expect(monitor.store.get().status).toBe("offline");
  });
});

describe("applyLatencyReport", () => {
  it("adds samples, keeps them across unknown values and drops gone players", () => {
    const first = applyLatencyReport(
      {},
      {
        console: 5,
        players: [
          { playerId: "p_aa", rtt: 20 },
          { playerId: "p_bb", rtt: 40 },
        ],
      },
    );
    const second = applyLatencyReport(first, {
      console: 5,
      players: [{ playerId: "p_aa", rtt: null }],
    });
    const third = applyLatencyReport(second, {
      console: 5,
      players: [{ playerId: "p_aa", rtt: 40 }],
    });

    expect(second).toEqual({
      p_aa: { rtt: null, average: 20, samples: [20] },
    });
    expect(third.p_aa).toEqual({ rtt: 40, average: 30, samples: [20, 40] });
  });
});

describe("estimateInputLatency", () => {
  it("adds the pad's and the console's half round trips", () => {
    expect(estimateInputLatency(40, 20)).toBe(30);
    expect(estimateInputLatency(null, 20)).toBeNull();
    expect(estimateInputLatency(40, null)).toBeNull();
  });
});
