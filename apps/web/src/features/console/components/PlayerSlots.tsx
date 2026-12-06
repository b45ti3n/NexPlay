import { LIMITS, type Player, type RoomState } from "@nexplay/protocol";
import { Avatar } from "../../../shared/ui/Avatar";

function playerStatus(player: Player): string {
  if (!player.connected) return "Reconnecting…";
  return player.isHost ? "Host" : "Connected";
}

function SeatedSlot({ player }: { player: Player }) {
  return (
    <li className="flex min-w-0 items-center gap-3">
      <Avatar
        avatarId={player.avatarId}
        className="size-16"
        slot={player.slot}
      />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-xl font-extrabold">
          {player.nickname}
        </span>
        <span className="text-ink-muted">{playerStatus(player)}</span>
      </span>
    </li>
  );
}

function OpenSlot() {
  return (
    <li className="flex items-center gap-3 text-ink-subtle">
      <svg aria-hidden="true" className="size-16 shrink-0" viewBox="0 0 92 92">
        <circle
          className="stroke-line"
          cx="46"
          cy="46"
          fill="none"
          r="42"
          strokeDasharray="3 8"
          strokeLinecap="round"
          strokeWidth="3.5"
        />
        <path
          className="stroke-ink-subtle"
          d="M46 34v24M34 46h24"
          strokeLinecap="round"
          strokeWidth="5"
        />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className="text-xl font-extrabold">Open slot</span>
        <span>Waiting for a player</span>
      </span>
    </li>
  );
}

/** The four seats, in slot order: players, then open slots. */
export function PlayerSlots({ room }: { room: RoomState }) {
  const players = [...room.players].sort((a, b) => a.slot - b.slot);
  const open = Math.max(0, LIMITS.maxPlayers - players.length);

  return (
    <section aria-labelledby="players-heading" className="relative">
      <h2 className="sr-only" id="players-heading">
        Players
      </h2>
      <ul className="grid grid-cols-4 gap-6 px-1 max-lg:grid-cols-2 max-sm:grid-cols-1">
        {players.map((player) => (
          <SeatedSlot key={player.id} player={player} />
        ))}
        {Array.from({ length: open }, (_, index) => (
          // Open slots have no identity: the index is their only key.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above.
          <OpenSlot key={index} />
        ))}
      </ul>
    </section>
  );
}
