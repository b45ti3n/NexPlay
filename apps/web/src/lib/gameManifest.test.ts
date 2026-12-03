import { describe, expect, it } from "vitest";
import { isGameManifest, MOCK_GAMES } from "./gameManifest";

describe("game manifests", () => {
  it("accepts every mock manifest", () => {
    expect(MOCK_GAMES.length).toBeGreaterThan(0);
    expect(MOCK_GAMES.every(isGameManifest)).toBe(true);
  });

  it("rejects manifests with invalid player counts", () => {
    const sample = MOCK_GAMES.find((game) => game.id === "pixel-party");
    if (!sample) throw new Error("Missing pixel-party mock manifest");

    expect(
      isGameManifest({
        ...sample,
        players: { min: 5, max: 5 },
      }),
    ).toBe(false);
  });
});
