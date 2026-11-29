import type { Player, RoomState } from "@nexplay/protocol";
import { useId } from "react";
import { AvatarIcon } from "./AvatarIcon";

type PlayerListProps = {
  state: RoomState;
};

export function PlayerList({ state }: PlayerListProps) {
  const titleId = useId();

  return (
    <section className="player-panel" aria-labelledby={titleId}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">In this room</p>
          <h2 id={titleId}>Players</h2>
        </div>
        <span className="player-count">{state.players.length} / 4</span>
      </div>
      {state.players.length === 0 ? (
        <p className="empty-players">Waiting for the first player to join…</p>
      ) : (
        <ul className="player-list">
          {state.players.map((player) => (
            <PlayerCard key={player.id} player={player} />
          ))}
        </ul>
      )}
    </section>
  );
}

function PlayerCard({ player }: { player: Player }) {
  return (
    <li className="player-card">
      <AvatarIcon avatarId={player.avatarId} />
      <span className="player-name">{player.nickname}</span>
      {player.isHost && <span className="host-label">Host</span>}
      <span
        className={`connection-label${player.connected ? "" : " is-offline"}`}
      >
        <span aria-hidden="true">{player.connected ? "●" : "○"}</span>
        {player.connected ? "Connected" : "Reconnecting"}
      </span>
    </li>
  );
}
