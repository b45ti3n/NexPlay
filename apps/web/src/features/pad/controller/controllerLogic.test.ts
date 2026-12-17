import type { Component } from "@nexplay/protocol";
import { describe, expect, it } from "vitest";
import {
  arrowsToDirection,
  groupByZone,
  keyToArrow,
  pointToDirection,
  pressSource,
  releaseSource,
} from "./controllerLogic";

describe("pointToDirection", () => {
  it("returns none inside the deadzone", () => {
    expect(pointToDirection(0, 0, 4)).toBe("none");
    expect(pointToDirection(0.1, -0.1, 8)).toBe("none");
  });

  it("maps the four axes (y grows downwards)", () => {
    expect(pointToDirection(0, -1, 4)).toBe("up");
    expect(pointToDirection(0, 1, 4)).toBe("down");
    expect(pointToDirection(-1, 0, 4)).toBe("left");
    expect(pointToDirection(1, 0, 4)).toBe("right");
  });

  it("snaps diagonals to the nearest axis with 4 directions", () => {
    expect(pointToDirection(0.9, -0.5, 4)).toBe("right");
    expect(pointToDirection(0.5, -0.9, 4)).toBe("up");
  });

  it("returns diagonals with 8 directions", () => {
    expect(pointToDirection(0.7, -0.7, 8)).toBe("up-right");
    expect(pointToDirection(-0.7, -0.7, 8)).toBe("up-left");
    expect(pointToDirection(-0.7, 0.7, 8)).toBe("down-left");
    expect(pointToDirection(0.7, 0.7, 8)).toBe("down-right");
    expect(pointToDirection(1, 0.1, 8)).toBe("right");
  });
});

describe("arrowsToDirection", () => {
  it("returns none with no key held", () => {
    expect(arrowsToDirection([], 4)).toBe("none");
  });

  it("keeps only the newest key with 4 directions", () => {
    expect(arrowsToDirection(["up", "right"], 4)).toBe("right");
  });

  it("combines both axes with 8 directions", () => {
    expect(arrowsToDirection(["up", "left"], 8)).toBe("up-left");
    expect(arrowsToDirection(["down", "up", "right"], 8)).toBe("up-right");
    expect(arrowsToDirection(["left"], 8)).toBe("left");
  });

  it("maps arrow keys only", () => {
    expect(keyToArrow("ArrowUp")).toBe("up");
    expect(keyToArrow("a")).toBeUndefined();
  });
});

describe("groupByZone", () => {
  const button = (id: string, zone: Component["zone"]): Component => ({
    type: "button",
    id,
    label: id,
    zone,
    variant: "neutral",
    size: "md",
  });

  it("keeps zone order and drops empty zones", () => {
    const groups = groupByZone([
      button("b", "bottom"),
      button("r", "right"),
      button("l", "left"),
      button("r2", "right"),
    ]);
    expect(groups.map(([zone, list]) => [zone, list.map((c) => c.id)])).toEqual(
      [
        ["left", ["l"]],
        ["right", ["r", "r2"]],
        ["bottom", ["b"]],
      ],
    );
  });
});

describe("press and release sources", () => {
  it("sends down on the first press and up on the last release", () => {
    let s: ReadonlySet<string> = new Set();
    const a = pressSource(s, "p1");
    expect(a.send).toBe("down");
    s = a.sources;
    const b = pressSource(s, "key");
    expect(b.send).toBeNull();
    s = b.sources;
    const c = releaseSource(s, "p1");
    expect(c.send).toBeNull();
    s = c.sources;
    const d = releaseSource(s, "key");
    expect(d.send).toBe("up");
    expect(d.sources.size).toBe(0);
  });

  it("ignores repeated presses and unknown releases", () => {
    const s = pressSource(new Set(), "p1").sources;
    expect(pressSource(s, "p1").send).toBeNull();
    expect(releaseSource(s, "p2").send).toBeNull();
  });
});
