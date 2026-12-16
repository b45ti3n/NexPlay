import { describe, expect, it } from "vitest";
import {
  carouselSlots,
  nearestPosition,
  shouldBrowse,
  stepOf,
  visibleRadius,
  wrapIndex,
} from "./carousel";

describe("wrapIndex", () => {
  it("loops past both ends", () => {
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(-7, 3)).toBe(2);
    expect(wrapIndex(10, 3)).toBe(1);
  });
});

describe("nearestPosition", () => {
  it("finds the closest position showing a game, either way round", () => {
    expect(nearestPosition(0, 2, 3)).toBe(-1); // one step left, not two right
    expect(nearestPosition(5, 0, 3)).toBe(6);
    expect(nearestPosition(4, 1, 3)).toBe(4);
    expect(nearestPosition(-2, 0, 5)).toBe(0);
  });
});

describe("carouselSlots", () => {
  it("shows one game on each side of a short list, plus a parked card per side", () => {
    expect(
      carouselSlots(3, 3).map(({ position, index, offset, hidden }) => ({
        position,
        index,
        offset,
        hidden,
      })),
    ).toEqual([
      { position: 1, index: 1, offset: -2, hidden: true },
      { position: 2, index: 2, offset: -1, hidden: false },
      { position: 3, index: 0, offset: 0, hidden: false },
      { position: 4, index: 1, offset: 1, hidden: false },
      { position: 5, index: 2, offset: 2, hidden: true },
    ]);
  });

  it("keeps slot keys stable when moving, so cards slide", () => {
    const before = carouselSlots(0, 3).map((s) => s.position);
    const after = carouselSlots(1, 3).map((s) => s.position);
    expect(after.filter((p) => before.includes(p))).toHaveLength(4);
  });

  it("puts the center card in front, full size", () => {
    const center = carouselSlots(0, 6).find((s) => s.offset === 0);
    expect(center).toMatchObject({ scale: 1, opacity: 1, hidden: false });
    expect(carouselSlots(0, 6)).toHaveLength(7);
  });

  it("shows a single game alone", () => {
    expect(carouselSlots(0, 1).filter((s) => !s.hidden)).toHaveLength(1);
    expect(carouselSlots(0, 0)).toEqual([]);
  });
});

describe("visibleRadius", () => {
  it("grows with the list", () => {
    expect([1, 2, 3, 4, 5, 9].map(visibleRadius)).toEqual([0, 1, 1, 1, 2, 2]);
  });
});

describe("keys", () => {
  const press = (
    key: string,
    extra: Partial<Parameters<typeof shouldBrowse>[0]> = {},
  ) =>
    shouldBrowse({
      key,
      altKey: false,
      ctrlKey: false,
      metaKey: false,
      defaultPrevented: false,
      target: { closest: () => null } as unknown as EventTarget,
      ...extra,
    });

  it("browses with left and right only", () => {
    expect(press("ArrowLeft")).toBe(true);
    expect(press("ArrowRight")).toBe(true);
    expect(press("Home")).toBe(false);
    expect(press("Enter")).toBe(false);
    expect(stepOf("ArrowLeft")).toBe(-1);
  });

  it("leaves shortcuts, handled keys and form fields alone", () => {
    expect(press("ArrowLeft", { altKey: true })).toBe(false);
    expect(press("ArrowLeft", { defaultPrevented: true })).toBe(false);
    expect(
      press("ArrowLeft", {
        target: { closest: () => ({}) } as unknown as EventTarget,
      }),
    ).toBe(false);
  });
});
