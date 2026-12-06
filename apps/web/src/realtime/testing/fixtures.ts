import type { Player, RoomState } from "@nexplay/protocol";

export const A11Y = {
  largeText: false,
  reduceFlashing: false,
  noVibration: false,
};
export const CODE = "AB2CD";
export const TOKEN = "t".repeat(22);

export function player(overrides: Partial<Player> = {}): Player {
  return {
    id: "p_ab12",
    slot: 0,
    nickname: "Alex",
    avatarId: "avatar-01",
    connected: true,
    isHost: true,
    a11y: A11Y,
    ...overrides,
  };
}

export function roomState(overrides: Partial<RoomState> = {}): RoomState {
  return {
    rev: 0,
    code: CODE,
    phase: "lobby",
    hostId: null,
    selectedGameId: null,
    game: null,
    players: [],
    results: null,
    notice: null,
    ...overrides,
  };
}
