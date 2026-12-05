import { LIMITS, type Player, type RoomState } from "@nexplay/protocol";
import { cx } from "../../../shared/ui/cx";
import { Kicker } from "../../../shared/ui/typography";

/** Full class names, so Tailwind can find them in the source. */
const AVATAR_TONES = [
  "bg-avatar-0 text-avatar-0-ink",
  "bg-avatar-1 text-avatar-1-ink",
  "bg-avatar-2 text-avatar-2-ink",
  "bg-avatar-3 text-avatar-3-ink",
  "bg-avatar-4 text-avatar-4-ink",
  "bg-avatar-5 text-avatar-5-ink",
] as const;

const AVATAR = "grid size-10 shrink-0 place-items-center rounded-full";
const SLOT = "flex min-h-16 items-center gap-3 border-t border-line";

function PlayerAvatar({ player }: { player: Player }) {
  const tone = Number(player.avatarId.slice(-2)) % AVATAR_TONES.length;
  return (
    <span
      aria-hidden="true"
      className={cx(AVATAR, "text-lg font-bold", AVATAR_TONES[tone])}
    >
      {player.nickname.slice(0, 1).toLocaleUpperCase("en")}
    </span>
  );
}

function PlayerRow({ player }: { player: Player }) {
  return (
    <li className={SLOT}>
      <PlayerAvatar player={player} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate font-semibold">{player.nickname}</span>
        <span
          className={cx(
            "text-xs",
            player.connected ? "text-success" : "text-warning",
          )}
        >
          {player.connected ? "Connected" : "Waiting to reconnect"}
        </span>
      </span>
      {player.isHost && (
        <span className="rounded border border-highlight-line px-2 py-1 text-xs font-bold uppercase tracking-wide text-highlight">
          Host
        </span>
      )}
    </li>
  );
}

/** The room's seats: players first, then the free ones. */
export function PlayerList({ room }: { room: RoomState }) {
  const freeSlots = LIMITS.maxPlayers - room.players.length;

  return (
    <section
      aria-labelledby="players-heading"
      className="rounded-lg border border-line-strong bg-surface px-6 pt-6 pb-2.5 max-sm:px-4.5"
    >
      <header className="mb-2.5 flex items-center justify-between gap-4">
        <div>
          <Kicker>In the room</Kicker>
          <h2
            className="text-2xl font-bold tracking-tight"
            id="players-heading"
          >
            Players
          </h2>
        </div>
        <span className="text-ink-muted tabular-nums">
          {room.players.length} / {LIMITS.maxPlayers}
        </span>
      </header>

      <ul>
        {room.players.map((player) => (
          <PlayerRow key={player.id} player={player} />
        ))}
        {Array.from({ length: freeSlots }, (_, index) => (
          // Free seats have no identity: the index is their only key.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above.
          <li className={cx(SLOT, "text-sm text-ink-subtle")} key={index}>
            <span
              aria-hidden="true"
              className={cx(AVATAR, "border border-dashed border-line-control")}
            >
              +
            </span>
            <span>Waiting for a player</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
