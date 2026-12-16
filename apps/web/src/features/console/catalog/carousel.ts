/**
 * The game library is an endless carousel: after the last game comes the
 * first again. It keeps a `position` that grows or shrinks without bound;
 * the game shown is `position` wrapped into the list. Cards are keyed by
 * position, so a card that wraps around slides in from the side it comes
 * from instead of flying across the stage.
 */

export type CarouselKey = "ArrowLeft" | "ArrowRight";

export function isCarouselKey(key: string): key is CarouselKey {
  return key === "ArrowLeft" || key === "ArrowRight";
}

export const stepOf = (key: CarouselKey): -1 | 1 =>
  key === "ArrowLeft" ? -1 : 1;

/** The game shown at `position` in a list of `count` games. */
export function wrapIndex(position: number, count: number): number {
  if (count <= 0) return 0;
  return ((position % count) + count) % count;
}

/** The position nearest to `from` that shows game `index`. */
export function nearestPosition(
  from: number,
  index: number,
  count: number,
): number {
  if (count <= 0) return from;
  const delta = wrapIndex(index - from, count);
  return delta <= count / 2 ? from + delta : from + delta - count;
}

/**
 * Cards shown on each side of the center. Never more than the other games,
 * so a short list does not show the same game twice on one side.
 */
export function visibleRadius(count: number): number {
  if (count <= 1) return 0;
  if (count <= 4) return 1;
  return 2;
}

export type CarouselSlot = {
  /** Stable key: the slot's position on the endless strip. */
  position: number;
  /** The game in this slot. */
  index: number;
  /** Distance from the center, in card steps. */
  offset: number;
  /** Parked just outside the view, ready to slide in. */
  hidden: boolean;
  scale: number;
  opacity: number;
};

const SCALES = [1, 0.8, 0.64];
const OPACITIES = [1, 0.8, 0.6];

/** The cards to draw around `position`, plus one parked on each side. */
export function carouselSlots(position: number, count: number): CarouselSlot[] {
  if (count <= 0) return [];
  const radius = visibleRadius(count);
  const slots: CarouselSlot[] = [];
  for (let offset = -radius - 1; offset <= radius + 1; offset++) {
    const distance = Math.abs(offset);
    const hidden = distance > radius;
    slots.push({
      position: position + offset,
      index: wrapIndex(position + offset, count),
      offset,
      hidden,
      scale: SCALES[Math.min(distance, SCALES.length - 1)] ?? 0.64,
      opacity: hidden ? 0 : (OPACITIES[distance] ?? 0.6),
    });
  }
  return slots;
}

/**
 * Whether a key press should browse the library. Typing in a field, a
 * shortcut with a modifier, or keys inside an open dialog are left alone.
 */
export function shouldBrowse(event: {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  defaultPrevented: boolean;
  target: EventTarget | null;
}): boolean {
  if (!isCarouselKey(event.key) || event.defaultPrevented) return false;
  if (event.altKey || event.ctrlKey || event.metaKey) return false;
  const target = event.target as {
    closest?: (selector: string) => unknown;
    isContentEditable?: boolean;
  } | null;
  if (target?.isContentEditable) return false;
  return !target?.closest?.("input, textarea, select, dialog");
}
