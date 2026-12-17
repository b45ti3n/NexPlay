import {
  type Component,
  type DPAD_DIRECTIONS,
  LAYOUT_ZONES,
  type LayoutZone,
} from "@nexplay/protocol";

export type DpadDirection = (typeof DPAD_DIRECTIONS)[number];
export type DpadArrow = "up" | "down" | "left" | "right";

/** Below this share of the pad's radius the thumb is at rest: `none`. */
export const DPAD_DEADZONE = 0.25;

/**
 * Direction of a point on the dpad, relative to its center (screen axes: y
 * grows downwards). `dx` and `dy` are in pad radii, so 1 is the edge.
 * 4 directions: sectors of 90° around each axis; 8: sectors of 45°.
 */
export function pointToDirection(
  dx: number,
  dy: number,
  directions: 4 | 8,
  deadzone = DPAD_DEADZONE,
): DpadDirection {
  if (Math.hypot(dx, dy) < deadzone) return "none";
  // Counterclockwise from the right, in [0, 360).
  const angle = (Math.atan2(-dy, dx) * 180) / Math.PI + 360;
  const step = 360 / directions;
  const sector = Math.round((angle % 360) / step) % directions;
  const order: DpadDirection[] =
    directions === 4
      ? ["right", "up", "left", "down"]
      : [
          "right",
          "up-right",
          "up",
          "up-left",
          "left",
          "down-left",
          "down",
          "down-right",
        ];
  return order[sector] ?? "none";
}

/**
 * Direction from the arrow keys held down, oldest first. The newest key of
 * each axis wins; with 4 directions only the newest key counts.
 */
export function arrowsToDirection(
  held: readonly DpadArrow[],
  directions: 4 | 8,
): DpadDirection {
  if (held.length === 0) return "none";
  if (directions === 4) return held[held.length - 1] ?? "none";
  const vertical = held.findLast((k) => k === "up" || k === "down");
  const horizontal = held.findLast((k) => k === "left" || k === "right");
  if (vertical && horizontal) {
    return `${vertical}-${horizontal}` as DpadDirection;
  }
  return vertical ?? horizontal ?? "none";
}

const ARROW_KEYS: Record<string, DpadArrow> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/** The arrow a keyboard key stands for, if any. */
export function keyToArrow(key: string): DpadArrow | undefined {
  return ARROW_KEYS[key];
}

/** Non-empty zones in display order (also the portrait stacking order). */
export function groupByZone(
  components: readonly Component[],
): [LayoutZone, Component[]][] {
  return LAYOUT_ZONES.map(
    (zone) =>
      [zone, components.filter((c) => c.zone === zone)] as [
        LayoutZone,
        Component[],
      ],
  ).filter(([, list]) => list.length > 0);
}

/**
 * A button can be held by several sources at once (fingers, the keyboard).
 * It is `down` from the first press to the last release: these return the
 * new set of sources and the state to send, if it changed.
 */
export function pressSource(
  sources: ReadonlySet<string>,
  source: string,
): { sources: ReadonlySet<string>; send: "down" | null } {
  if (sources.has(source)) return { sources, send: null };
  const next = new Set(sources).add(source);
  return { sources: next, send: sources.size === 0 ? "down" : null };
}

export function releaseSource(
  sources: ReadonlySet<string>,
  source: string,
): { sources: ReadonlySet<string>; send: "up" | null } {
  if (!sources.has(source)) return { sources, send: null };
  const next = new Set(sources);
  next.delete(source);
  return { sources: next, send: next.size === 0 ? "up" : null };
}
