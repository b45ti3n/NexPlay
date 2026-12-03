import type { Player, RoomState } from "@nexplay/protocol";

type LobbyPlayerListProps = {
  room: RoomState;
};

const EMPTY_SLOT_KEYS = [
  "empty-slot-one",
  "empty-slot-two",
  "empty-slot-three",
  "empty-slot-four",
] as const;

function PlayerAvatar({ player }: { player: Player }) {
  const avatarTone = Number(player.avatarId.slice(-2)) % 6;

  return (
    <span
      aria-hidden="true"
      className={`player-avatar player-avatar-${avatarTone}`}
    >
      {player.nickname.slice(0, 1).toLocaleUpperCase("fr")}
    </span>
  );
}

export function LobbyPlayerList({ room }: LobbyPlayerListProps) {
  const players = room.players.slice(0, 4);

  return (
    <section aria-labelledby="players-heading" className="players-panel">
      <header className="panel-heading">
        <div>
          <p className="panel-kicker">Dans le salon</p>
          <h2 id="players-heading">Joueurs</h2>
        </div>
        <span className="player-count">{players.length} / 4</span>
      </header>

      <ul className="players-list">
        {players.map((player) => {
          const isHost = player.isHost || player.id === room.hostId;
          return (
            <li className="player-slot" key={player.id}>
              <PlayerAvatar player={player} />
              <span className="player-details">
                <span className="player-name">{player.nickname}</span>
                <span
                  className={
                    player.connected
                      ? "player-connection"
                      : "player-connection player-connection-away"
                  }
                >
                  {player.connected ? "Connecté" : "Reconnexion en attente"}
                </span>
              </span>
              {isHost && <span className="host-label">Hôte</span>}
            </li>
          );
        })}
        {EMPTY_SLOT_KEYS.slice(players.length).map((slotKey) => (
          <li className="player-slot player-slot-empty" key={slotKey}>
            <span aria-hidden="true" className="empty-avatar">
              +
            </span>
            <span>En attente d’un joueur</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
