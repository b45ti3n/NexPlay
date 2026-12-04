import { describe, expect, it } from "vitest";
import { isGameManifest } from "./gameManifest";

describe("game manifests", () => {
  it("rejects manifests with invalid player counts", () => {
    expect(
      isGameManifest({
        id: "sample-game",
        name: "Sample Game",
        version: "1.0.0",
        description: "",
        type: "party",
        players: { min: 5, max: 5 },
        durationMinutes: 10,
        controller: { components: [], privateMessages: false, haptics: false },
        accessibility: {
          largeText: false,
          reduceFlashing: false,
          noVibration: false,
        },
        entry: "index.html",
        icon: { path: "", alt: "" },
      }),
    ).toBe(false);
  });
});
