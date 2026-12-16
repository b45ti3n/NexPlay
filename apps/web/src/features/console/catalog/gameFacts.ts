import type { CatalogGame, GameAccessibility } from "@nexplay/protocol";

type PlayerRange = CatalogGame["players"];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "2 to 4 players", "1 player", "3 players". */
export function playersText({ min, max }: PlayerRange): string {
  if (min === max) return plural(min, "player");
  return `${min} to ${max} players`;
}

/** "About 10 min". */
export function durationText(minutes: number): string {
  return `About ${Math.round(minutes)} min`;
}

export const GAME_TYPE_LABELS: Record<CatalogGame["type"], string> = {
  action: "Action",
  party: "Party",
  other: "Other",
};

const ACCESSIBILITY_LABELS: Record<keyof GameAccessibility, string> = {
  largeText: "Large text",
  reduceFlashing: "Reduced flashing",
  noVibration: "Plays without vibration",
};

/** The accessibility options a game supports, as short labels. */
export function accessibilityLabels(a11y: GameAccessibility): string[] {
  return (Object.keys(ACCESSIBILITY_LABELS) as (keyof GameAccessibility)[])
    .filter((option) => a11y[option])
    .map((option) => ACCESSIBILITY_LABELS[option]);
}

export type PlayerFit =
  | { fits: true }
  | {
      fits: false;
      code: "NOT_ENOUGH_PLAYERS" | "TOO_MANY_PLAYERS";
      /** The rule alone: "Needs at least 2 players". */
      need: string;
      /** The rule and the room: "Needs at least 2 players · 1 in the room". */
      reason: string;
    };

/**
 * Whether `count` seated players can start a game. The same rule the server
 * applies on `start` (§7); the server stays the authority, this only explains
 * a disabled button before anyone presses it.
 */
export function playerFit(range: PlayerRange, count: number): PlayerFit {
  const seated = `${count} in the room`;
  if (count < range.min) {
    const need = `Needs ${range.min === range.max ? "" : "at least "}${plural(range.min, "player")}`;
    return {
      fits: false,
      code: "NOT_ENOUGH_PLAYERS",
      need,
      reason: `${need} · ${seated}`,
    };
  }
  if (count > range.max) {
    const need = `For at most ${plural(range.max, "player")}`;
    return {
      fits: false,
      code: "TOO_MANY_PLAYERS",
      need,
      reason: `${need} · ${seated}`,
    };
  }
  return { fits: true };
}
