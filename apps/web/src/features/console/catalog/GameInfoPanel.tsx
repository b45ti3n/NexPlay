import type { CatalogGame } from "@nexplay/protocol";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { cx } from "../../../shared/ui/cx";
import { Label } from "../../../shared/ui/typography";
import {
  accessibilityLabels,
  durationText,
  GAME_TYPE_LABELS,
  playerFit,
  playersText,
} from "./gameFacts";

const chip =
  "inline-flex items-center rounded-full px-3.5 py-1 text-lg font-extrabold";

type GameInfoPanelProps = {
  game: CatalogGame;
  position: number;
  total: number;
  playerCount: number;
  /** The server has made this game the room's selected game. */
  confirmed: boolean;
  starting: boolean;
  onStart: () => void;
};

/**
 * The side panel: everything about the game in the center of the carousel,
 * and the way to start it. "Start game" waits for the server to confirm the
 * selection, and for the room to fit the game's player range.
 */
export function GameInfoPanel({
  game,
  position,
  total,
  playerCount,
  confirmed,
  starting,
  onStart,
}: GameInfoPanelProps) {
  const fit = playerFit(game.players, playerCount);
  const a11y = accessibilityLabels(game.accessibility);
  const canStart = confirmed && fit.fits && !starting;
  const hint = !confirmed
    ? "Selecting…"
    : fit.fits
      ? `Ready for ${playerCount} player${playerCount === 1 ? "" : "s"}.`
      : fit.reason;

  return (
    <Card
      aria-labelledby="game-info-name"
      className="flex flex-col gap-6 p-8 max-sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <Label>
          Game {position} of {total}
        </Label>
        <h2
          className="font-display text-[clamp(2rem,3.2vw,2.75rem)] leading-tight font-bold tracking-[-0.01em]"
          id="game-info-name"
        >
          {game.name}
        </h2>
      </div>

      <p className="text-xl leading-snug font-semibold text-ink-muted">
        {game.description}
      </p>
      <p className="sr-only">Cover: {game.cover.alt}.</p>

      <ul aria-label="Details" className="flex flex-wrap gap-2">
        <li className={cx(chip, "bg-chip")}>{playersText(game.players)}</li>
        <li className={cx(chip, "bg-chip")}>
          {durationText(game.durationMinutes)}
        </li>
        <li className={cx(chip, "bg-chip")}>{GAME_TYPE_LABELS[game.type]}</li>
      </ul>

      <p className="text-lg font-semibold text-ink-subtle">
        <span className="font-extrabold">Accessibility: </span>
        {a11y.length > 0 ? a11y.join(", ") : "no options declared"}
      </p>

      <div className="mt-auto flex flex-col gap-3 border-t-2 border-line-soft pt-6">
        <p
          className={cx(
            "self-start font-extrabold",
            confirmed && !fit.fits
              ? "rounded-2xl bg-warning-bg px-3.5 py-1 text-warning-ink"
              : "text-ink-muted",
          )}
          id="start-hint"
        >
          {hint}
        </p>
        <Button
          aria-describedby="start-hint"
          className="w-full"
          disabled={!canStart}
          onClick={onStart}
          size="lg"
          variant="primary"
        >
          {starting ? "Starting…" : "Start game"}
        </Button>
      </div>
    </Card>
  );
}
