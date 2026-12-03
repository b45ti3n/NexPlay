import { type Player, RoomCodeSchema } from "@nexplay/protocol";
import { describe, expect, it } from "vitest";
import { createMockLobbySession, describeRoomStateChange } from "./lobby";

describe("lobby helpers", () => {
  const code = RoomCodeSchema.parse("ABCDE");

  it("creates a four-seat mock lobby with a host", () => {
    const lobby = createMockLobbySession(code);

    expect(lobby.room.code).toBe(code);
    expect(lobby.room.players).toHaveLength(3);
    expect(lobby.room.players.filter((player) => player.isHost)).toHaveLength(
      1,
    );
    expect(lobby.room.players.every((player) => player.connected)).toBe(true);
  });

  it("describes player arrivals, departures, and reconnections", () => {
    const room = createMockLobbySession(code).room;
    const newcomer: Player = {
      id: "p_demo04",
      slot: 3,
      nickname: "Iris",
      avatarId: "avatar-02",
      connected: true,
      isHost: false,
      a11y: { largeText: false, reduceFlashing: false, noVibration: false },
    };

    expect(
      describeRoomStateChange(room, {
        ...room,
        players: [...room.players, newcomer],
      }),
    ).toBe("Iris a rejoint le salon.");

    expect(
      describeRoomStateChange(room, {
        ...room,
        players: room.players.slice(0, 2),
      }),
    ).toBe("Maya a quitté le salon.");

    const disconnectedRoom = {
      ...room,
      players: room.players.map((player) =>
        player.id === "p_demo02" ? { ...player, connected: false } : player,
      ),
    };

    expect(describeRoomStateChange(disconnectedRoom, room)).toBe(
      "Noah s’est reconnecté.",
    );
  });
});
