import {
  type PlayerId,
  type RttReportPayload,
  TIMEOUTS,
} from "@nexplay/protocol";
import { type NexPlaySocket, request } from "./socket";
import { createStore } from "./store";

/** Pongs missed in a row before the RTT is considered unknown. */
export const MISSED_PONGS_BEFORE_STALE = 2;
/** Samples kept for the rolling average. */
export const ROLLING_WINDOW = 10;

/**
 * - `offline`: not connected, nothing is measured.
 * - `measuring`: connected, first pong not received yet.
 * - `ok`: `rtt` is the last measured round trip.
 * - `stale`: the last pongs never came back, the RTT is unknown.
 */
export type LatencyStatus = "offline" | "measuring" | "ok" | "stale";

/** This client's own link to the server (§10). */
export type LinkLatency = {
  rtt: number | null;
  /** Rolling average of the last ROLLING_WINDOW samples. */
  average: number | null;
  /** Pongs missed in a row. */
  missed: number;
  status: LatencyStatus;
};

export const OFFLINE_LATENCY: LinkLatency = {
  rtt: null,
  average: null,
  missed: 0,
  status: "offline",
};

/** A player's RTT as the server reports it to the console (`rtt:report`). */
export type PlayerLatency = {
  rtt: number | null;
  average: number | null;
  samples: readonly number[];
};

export type PlayersLatency = Readonly<Record<PlayerId, PlayerLatency>>;

export function rollingAverage(samples: readonly number[]): number | null {
  if (samples.length === 0) return null;
  return samples.reduce((sum, value) => sum + value, 0) / samples.length;
}

function pushSample(samples: readonly number[], value: number): number[] {
  return [...samples, value].slice(-ROLLING_WINDOW);
}

/**
 * Merges an `rtt:report` into the players' latency. Players missing from the
 * report left the room and are dropped. A null RTT keeps the past samples
 * (the average stays meaningful) but shows the current value as unknown.
 */
export function applyLatencyReport(
  current: PlayersLatency,
  report: RttReportPayload,
): PlayersLatency {
  const next: Record<PlayerId, PlayerLatency> = {};
  for (const { playerId, rtt } of report.players) {
    const previous = current[playerId]?.samples ?? [];
    const samples = rtt === null ? previous : pushSample(previous, rtt);
    next[playerId] = { rtt, samples, average: rollingAverage(samples) };
  }
  return next;
}

/**
 * Estimated end-to-end input latency of §10: the pad's half round trip to
 * the server plus the console's. Clocks are never compared across devices.
 *
 * TODO(game frame time): add the game's frame time once games run (§10).
 */
export function estimateInputLatency(
  padRtt: number | null,
  consoleRtt: number | null,
): number | null {
  if (padRtt === null || consoleRtt === null) return null;
  return padRtt / 2 + consoleRtt / 2;
}

/**
 * Measures this client's RTT with `rtt:ping` every `rttPingIntervalMs` while
 * the socket is connected (§10). Only one ping is in flight at a time, and a
 * pong later than `rttPingTimeoutMs` counts as missed (its ack is dropped).
 * Each ping carries the last RTT so the server can track it.
 */
export class LatencyMonitor {
  readonly store = createStore<LinkLatency>(OFFLINE_LATENCY);
  private socket: NexPlaySocket | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight = false;
  /** Bumped on every stop, so a pong for an older connection is ignored. */
  private generation = 0;
  private samples: number[] = [];

  /** Starts measuring whenever `socket` is connected. */
  attach(socket: NexPlaySocket): void {
    this.stop();
    this.socket = socket;
    socket.on("connect", this.start);
    socket.on("disconnect", this.pause);
    if (socket.connected) this.start();
  }

  /** Stops measuring and forgets the socket. */
  stop(): void {
    this.pause();
    if (this.socket) {
      this.socket.off("connect", this.start);
      this.socket.off("disconnect", this.pause);
    }
    this.socket = null;
  }

  private readonly start = () => {
    this.pause();
    this.store.set({ ...OFFLINE_LATENCY, status: "measuring" });
    this.timer = setInterval(
      () => void this.ping(),
      TIMEOUTS.rttPingIntervalMs,
    );
    void this.ping();
  };

  private readonly pause = () => {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.generation++;
    this.inFlight = false;
    this.samples = [];
    this.store.set(OFFLINE_LATENCY);
  };

  private async ping(): Promise<void> {
    const socket = this.socket;
    if (!socket || this.inFlight) return;
    this.inFlight = true;
    const generation = this.generation;
    const current = this.store.get();
    const t = Date.now();
    // Only an RTT measured on the last ping is worth reporting.
    const payload =
      current.status === "ok" && current.missed === 0 && current.rtt !== null
        ? { t, rtt: current.rtt }
        : { t };

    const pong = await request(socket, "rtt:ping", payload, {
      timeoutMs: TIMEOUTS.rttPingTimeoutMs,
    });
    if (generation !== this.generation) return;
    this.inFlight = false;

    if (pong.ok) {
      const rtt = Math.max(0, Date.now() - t);
      this.samples = [...this.samples, rtt].slice(-ROLLING_WINDOW);
      this.store.set({
        rtt,
        average: rollingAverage(this.samples),
        missed: 0,
        status: "ok",
      });
      return;
    }
    this.store.update((latency) => {
      const missed = latency.missed + 1;
      if (missed < MISSED_PONGS_BEFORE_STALE) return { ...latency, missed };
      return { ...latency, rtt: null, missed, status: "stale" };
    });
  }
}
