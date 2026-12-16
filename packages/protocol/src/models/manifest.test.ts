import { describe, expect, test } from "vitest";
import { GameManifestSchema } from "./manifest";

const manifest = {
  id: "orbite",
  name: "Orbite",
  version: "1.0.0",
  description: "Course spatiale coopérative.",
  type: "action",
  players: { min: 1, max: 4 },
  durationMinutes: 12,
  controller: {
    layouts: {
      play: {
        title: "Pilotage",
        orientation: "landscape",
        components: [
          { type: "joystick", id: "move", label: "Se déplacer", zone: "left" },
          {
            type: "button",
            id: "boost",
            label: "Accélérer",
            zone: "right",
            icon: "bolt",
          },
        ],
      },
      vote: {
        title: "Vote",
        orientation: "portrait",
        components: [
          {
            type: "choice",
            id: "next",
            label: "Prochaine carte",
            options: [
              { id: "a", label: "Lune" },
              { id: "b", label: "Mars" },
            ],
            min: 1,
            max: 1,
            submitLabel: "Voter",
          },
        ],
      },
    },
    defaultLayout: "play",
    privateMessages: false,
    haptics: true,
  },
  accessibility: { largeText: true, reduceFlashing: false, noVibration: true },
  entry: "index.html",
  icon: { path: "icon.png", alt: "Illustration Orbite" },
  cover: { path: "cover.png", alt: "A rocket above the moon" },
};

describe("GameManifestSchema", () => {
  test("accepts a manifest with named layouts and applies layout defaults", () => {
    const parsed = GameManifestSchema.parse(manifest);
    expect(parsed.controller.layouts.play?.components[1]).toMatchObject({
      zone: "right",
      variant: "neutral",
      size: "md",
    });
  });

  test("rejects a defaultLayout that is not declared", () => {
    const result = GameManifestSchema.safeParse({
      ...manifest,
      controller: { ...manifest.controller, defaultLayout: "lobby" },
    });
    expect(result.success).toBe(false);
  });

  test("rejects a manifest without layouts", () => {
    const result = GameManifestSchema.safeParse({
      ...manifest,
      controller: { ...manifest.controller, layouts: {} },
    });
    expect(result.success).toBe(false);
  });

  test("rejects an invalid layout inside the manifest", () => {
    const result = GameManifestSchema.safeParse({
      ...manifest,
      controller: {
        ...manifest.controller,
        layouts: {
          play: { title: "Pilotage", orientation: "landscape", components: [] },
        },
      },
    });
    expect(result.success).toBe(false);
  });

  test.each([
    ["an absolute entry", { entry: "/index.html" }],
    ["an entry leaving the game folder", { entry: "../index.html" }],
    ["players.max below players.min", { players: { min: 3, max: 2 } }],
    ["more than 4 players", { players: { min: 1, max: 5 } }],
    [
      "an icon leaving the game folder",
      { icon: { path: "../x.png", alt: "X" } },
    ],
    ["an icon without alt text", { icon: { path: "icon.png", alt: "" } }],
    ["a manifest without cover", { cover: undefined }],
    [
      "a cover leaving the game folder",
      { cover: { path: "/c.png", alt: "C" } },
    ],
  ])("rejects %s", (_, extra) => {
    expect(
      GameManifestSchema.safeParse({ ...manifest, ...extra }).success,
    ).toBe(false);
  });
});
