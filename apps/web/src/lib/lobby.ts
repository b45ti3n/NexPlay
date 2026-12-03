import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  type RoomCode,
  RoomCodeSchema,
  type RoomState,
} from "@nexplay/protocol";

export type LobbySession = {
  mode: "mock" | "server";
  connection: "mock" | "connected" | "disconnected" | "closed";
  room: RoomState;
  activity: string | null;
  closeReason: string | null;
};

const mockPlayers: RoomState["players"] = [
  {
    id: "p_demo01",
    slot: 0,
    nickname: "Lina",
    avatarId: "avatar-01",
    connected: true,
    isHost: true,
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  },
  {
    id: "p_demo02",
    slot: 1,
    nickname: "Noah",
    avatarId: "avatar-04",
    connected: true,
    isHost: false,
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  },
  {
    id: "p_demo03",
    slot: 2,
    nickname: "Maya",
    avatarId: "avatar-08",
    connected: true,
    isHost: false,
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  },
];

export function createMockRoomCode(): RoomCode {
  const randomBytes = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH));
  const code = Array.from(randomBytes, (byte) =>
    ROOM_CODE_ALPHABET.charAt(byte % ROOM_CODE_ALPHABET.length),
  ).join("");

  return RoomCodeSchema.parse(code);
}

export function createMockLobbySession(
  code: RoomCode = createMockRoomCode(),
): LobbySession {
  const players = mockPlayers.map((player) => ({ ...player }));
  return {
    mode: "mock",
    connection: "mock",
    activity: null,
    closeReason: null,
    room: {
      rev: 0,
      code,
      phase: "lobby",
      hostId: players[0]?.id ?? null,
      selectedGameId: null,
      game: null,
      players,
      results: null,
      notice: null,
    },
  };
}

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
