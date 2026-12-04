import type { RoomState } from "@nexplay/protocol";

export type LobbySession = {
  connection: "connected" | "disconnected" | "closed";
  room: RoomState;
  activity: string | null;
  closeReason: string | null;
};

export function describeRoomStateChange(
  previous: RoomState,
  current: RoomState,
): string | null {
  const previousPlayers = new Map(
    previous.players.map((player) => [player.id, player]),
  );
  const currentPlayers = new Map(
    current.players.map((player) => [player.id, player]),
  );
  const changes: string[] = [];

  for (const player of current.players) {
    const previousPlayer = previousPlayers.get(player.id);
    if (!previousPlayer) {
      changes.push(`${player.nickname} a rejoint le salon.`);
    } else if (!previousPlayer.connected && player.connected) {
      changes.push(`${player.nickname} s’est reconnecté.`);
    } else if (previousPlayer.connected && !player.connected) {
      changes.push(`${player.nickname} s’est déconnecté.`);
    }
  }

  for (const player of previous.players) {
    if (!currentPlayers.has(player.id)) {
      changes.push(`${player.nickname} a quitté le salon.`);
    }
  }

  return changes.length > 0 ? changes.join(" ") : null;
}
