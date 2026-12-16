import { describe, expect, it } from "vitest";
import {
  accessibilityLabels,
  durationText,
  playerFit,
  playersText,
} from "./gameFacts";

describe("game facts", () => {
  it("writes player ranges", () => {
    expect(playersText({ min: 2, max: 4 })).toBe("2 to 4 players");
    expect(playersText({ min: 1, max: 1 })).toBe("1 player");
    expect(playersText({ min: 3, max: 3 })).toBe("3 players");
  });

  it("writes durations", () => {
    expect(durationText(12)).toBe("About 12 min");
    expect(durationText(2.4)).toBe("About 2 min");
  });

  it("lists supported accessibility options in a fixed order", () => {
    expect(
      accessibilityLabels({
        noVibration: true,
        largeText: true,
        reduceFlashing: false,
      }),
    ).toEqual(["Large text", "Plays without vibration"]);
  });

  it("explains why a player count does not fit", () => {
    expect(playerFit({ min: 2, max: 4 }, 2)).toEqual({ fits: true });
    expect(playerFit({ min: 2, max: 4 }, 1)).toEqual({
      fits: false,
      code: "NOT_ENOUGH_PLAYERS",
      need: "Needs at least 2 players",
      reason: "Needs at least 2 players · 1 in the room",
    });
    expect(playerFit({ min: 3, max: 3 }, 0)).toMatchObject({
      reason: "Needs 3 players · 0 in the room",
    });
    expect(playerFit({ min: 1, max: 3 }, 4)).toEqual({
      fits: false,
      code: "TOO_MANY_PLAYERS",
      need: "For at most 3 players",
      reason: "For at most 3 players · 4 in the room",
    });
  });
});
