import { describe, expect, it } from "vitest";
import { formatMs, linkStatus, playerStatus } from "./latencyFormat";

describe("latency formatting", () => {
  it("rounds milliseconds and shows a dash when unknown", () => {
    expect(formatMs(41.6)).toBe("42 ms");
    expect(formatMs(null)).toBe("—");
  });

  it("describes the console's own link", () => {
    const base = { rtt: null, average: null, missed: 0 };
    expect(linkStatus({ ...base, status: "offline" })).toBe("Offline");
    expect(linkStatus({ ...base, status: "measuring", missed: 1 })).toBe(
      "Late pong",
    );
    expect(linkStatus({ ...base, status: "stale" })).toBe("No response");
  });

  it("describes a player's link from the server's report", () => {
    expect(playerStatus(false, undefined)).toBe("Disconnected");
    expect(playerStatus(true, undefined)).toBe("Measuring…");
    expect(playerStatus(true, { rtt: null, average: 20, samples: [20] })).toBe(
      "No response",
    );
    expect(playerStatus(true, { rtt: 20, average: 20, samples: [20] })).toBe(
      "OK",
    );
  });
});
