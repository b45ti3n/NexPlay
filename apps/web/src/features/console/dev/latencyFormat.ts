import type {
  LatencyStatus,
  LinkLatency,
  PlayerLatency,
} from "../../../realtime";

/** Target of §10 for the estimated input latency on a local network. */
export const LATENCY_TARGET_MS = 100;

export function formatMs(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)} ms`;
}

const LINK_STATUS: Record<LatencyStatus, string> = {
  offline: "Offline",
  measuring: "Measuring…",
  ok: "OK",
  stale: "No response",
};

export function linkStatus(latency: LinkLatency): string {
  if (latency.status === "measuring" && latency.missed > 0) return "Late pong";
  return LINK_STATUS[latency.status];
}

export function playerStatus(
  connected: boolean,
  latency: PlayerLatency | undefined,
): string {
  if (!connected) return "Disconnected";
  if (!latency || (latency.rtt === null && latency.samples.length === 0)) {
    return "Measuring…";
  }
  return latency.rtt === null ? "No response" : "OK";
}
