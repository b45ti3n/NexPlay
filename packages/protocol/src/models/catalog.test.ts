import { describe, expect, test } from "vitest";
import { CatalogGameSchema, CatalogResponseSchema } from "./catalog";

const game = {
  id: "orbit",
  name: "Orbit",
  description: "A cooperative space race.",
  type: "action",
  players: { min: 1, max: 4 },
  durationMinutes: 12,
  accessibility: { largeText: true, reduceFlashing: false, noVibration: true },
  icon: { url: "http://localhost:3000/games/orbit/icon.svg", alt: "A rocket" },
  cover: {
    url: "http://localhost:3000/games/orbit/cover.svg",
    alt: "A rocket above the moon",
  },
};

describe("CatalogResponseSchema", () => {
  test("accepts a list of public game entries", () => {
    expect(CatalogResponseSchema.parse({ games: [game] })).toEqual({
      games: [game],
    });
  });

  test.each([
    ["a relative icon url", { icon: { url: "icon.svg", alt: "A rocket" } }],
    ["an icon without alt text", { icon: { url: game.icon.url, alt: "" } }],
    ["a cover without alt text", { cover: { url: game.cover.url, alt: "" } }],
    ["players.max below players.min", { players: { min: 3, max: 2 } }],
    ["an unknown type", { type: "puzzle" }],
  ])("rejects %s", (_, extra) => {
    expect(CatalogGameSchema.safeParse({ ...game, ...extra }).success).toBe(
      false,
    );
  });
});
