import type { RoomCode } from "@nexplay/protocol";

/** One clay tile per character, each in its own color. */
const TILE_COLORS = [
  "bg-player-0",
  "bg-player-1",
  "bg-player-2",
  "bg-player-3",
  "bg-player-4",
] as const;

/** The room code as big colored tiles, read out as single characters. */
export function RoomCodeTiles({ code }: { code: RoomCode }) {
  return (
    <p className="flex flex-wrap justify-center gap-[clamp(10px,1.4vw,20px)]">
      <span className="sr-only">{code.split("").join(" ")}</span>
      {code.split("").map((char, index) => (
        <span
          aria-hidden="true"
          className={`grid aspect-[150/176] w-[clamp(64px,9vw,132px)] place-items-center rounded-tile font-display text-tile font-bold text-on-player shadow-tile ${TILE_COLORS[index % TILE_COLORS.length]}`}
          // A code may repeat a character: its position is its identity.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above.
          key={index}
        >
          {char}
        </span>
      ))}
    </p>
  );
}
