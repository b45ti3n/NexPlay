import type { CatalogGame } from "@nexplay/protocol";
import { type RefObject, useEffect, useRef } from "react";
import { cx } from "../../../shared/ui/cx";
import { carouselSlots, wrapIndex } from "./carousel";

/** Width of the center card; neighbours are scaled down from it. */
const CARD_WIDTH = "clamp(10rem, 14vw, 13.5rem)";
/** Distance between two cards, center to center. */
const STEP = "clamp(9.5rem, 13vw, 12.5rem)";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden="true" className="size-7" viewBox="0 0 24 24">
      <path
        d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
    </svg>
  );
}

function ArrowButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={direction === "left" ? "Previous game" : "Next game"}
      className={cx(
        "absolute top-1/2 z-10 flex size-16 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-card text-ink shadow-soft transition motion-reduce:transition-none",
        "enabled:hover:bg-card-soft disabled:hidden contrast-more:ring-2 contrast-more:ring-ink",
        direction === "left" ? "left-0" : "right-0",
      )}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Chevron direction={direction} />
    </button>
  );
}

type GameCarouselProps = {
  games: CatalogGame[];
  /** Position on the endless strip; the game shown is it wrapped. */
  position: number;
  /** The center game is the room's selected game (confirmed by the server). */
  confirmed: boolean;
  onMove: (position: number) => void;
  /** Enter or click on the game in the center. */
  onActivate: () => void;
  /** The game in the center, which holds the keyboard focus. */
  centerRef: RefObject<HTMLButtonElement>;
};

/**
 * The library's endless carousel of game cards (WAI-ARIA carousel pattern).
 * The center card is the one in the tab order, and focus follows it; the
 * cards around it are for the eye and the mouse (screen readers use the
 * previous and next buttons). The arrow keys are handled by the page, so a
 * TV remote works from anywhere. The sides fade out: the strip has no edge.
 */
export function GameCarousel({
  games,
  position,
  confirmed,
  onMove,
  onActivate,
  centerRef,
}: GameCarouselProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const count = games.length;
  const current = wrapIndex(position, count);

  // Focus was on the strip: it moves with the card in the center.
  useEffect(() => {
    if (current < 0) return;
    if (stageRef.current?.contains(document.activeElement)) {
      centerRef.current?.focus();
    }
  }, [current, centerRef]);

  return (
    <section
      aria-label="Games"
      aria-roledescription="carousel"
      className="relative"
    >
      <ArrowButton
        direction="left"
        disabled={count < 2}
        onClick={() => onMove(position - 1)}
      />
      <div
        className="relative h-[calc(clamp(10rem,14vw,13.5rem)*4/3+6.5rem)] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]"
        ref={stageRef}
      >
        {carouselSlots(position, count).map((slot) => {
          const game = games[slot.index] as CatalogGame;
          const isCenter = slot.offset === 0;
          return (
            <button
              aria-describedby={isCenter ? "library-keys" : undefined}
              aria-hidden={isCenter ? undefined : true}
              aria-label={
                isCenter
                  ? `${game.name}, ${slot.index + 1} of ${count}`
                  : undefined
              }
              aria-roledescription={isCenter ? "slide" : undefined}
              className={cx(
                "group absolute top-1/2 left-1/2 cursor-pointer rounded-card text-left outline-none transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
                slot.hidden && "pointer-events-none",
              )}
              key={slot.position}
              onClick={() => (isCenter ? onActivate() : onMove(slot.position))}
              ref={isCenter ? centerRef : undefined}
              style={{
                width: CARD_WIDTH,
                opacity: slot.opacity,
                zIndex: 10 - Math.abs(slot.offset),
                transform: `translate(calc(-50% + ${slot.offset} * ${STEP}), -50%) scale(${slot.scale})`,
              }}
              tabIndex={isCenter ? 0 : -1}
              type="button"
            >
              <GameCard confirmed={isCenter && confirmed} game={game} />
            </button>
          );
        })}
      </div>
      <ArrowButton
        direction="right"
        disabled={count < 2}
        onClick={() => onMove(position + 1)}
      />
    </section>
  );
}

/** A game as a collectible card: 3:4 cover art, the name underneath. */
function GameCard({
  game,
  confirmed,
}: {
  game: CatalogGame;
  confirmed: boolean;
}) {
  return (
    <span
      className={cx(
        "flex flex-col gap-3 rounded-card bg-card p-3 pb-4 shadow-card transition-shadow motion-reduce:transition-none",
        "outline-offset-6 group-focus-visible:outline-4 group-focus-visible:outline-ink",
        "contrast-more:ring-2 contrast-more:ring-ink",
        confirmed && "ring-6 ring-ink contrast-more:ring-6",
      )}
    >
      <img
        alt=""
        className="aspect-[3/4] w-full rounded-[2.25rem] bg-card-soft object-cover"
        height={400}
        src={game.cover.url}
        width={300}
      />
      <span className="line-clamp-2 px-2 text-center font-display text-[clamp(1.25rem,1.6vw,1.5rem)] leading-tight font-bold text-balance">
        {game.name}
      </span>
    </span>
  );
}
