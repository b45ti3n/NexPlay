import { type Player, RoomCodeSchema, type RoomState } from "@nexplay/protocol";
import { describe, expect, it } from "vitest";
import { describeRoomStateChange } from "./lobby";

describe("lobby helpers", () => {
  const code = RoomCodeSchema.parse("ABCDE");

  it("describes player arrivals, departures, and reconnections", () => {
    const room: RoomState = {
      rev: 0,
      code,
      phase: "lobby",
      hostId: "host-1",
      selectedGameId: null,
      game: null,
      players: [
        {
          id: "p1",
          slot: 0,
          nickname: "Alex",
          avatarId: "avatar-01",
          connected: true,
          isHost: true,
          a11y: { largeText: false, reduceFlashing: false, noVibration: false },
        },
        {
          id: "p2",
          slot: 1,
          nickname: "Sam",
          avatarId: "avatar-02",
          connected: true,
          isHost: false,
          a11y: { largeText: false, reduceFlashing: false, noVibration: false },
        },
        {
          id: "p3",
          slot: 2,
          nickname: "Jo",
          avatarId: "avatar-03",
          connected: true,
          isHost: false,
          a11y: { largeText: false, reduceFlashing: false, noVibration: false },
        },
      ],
      results: null,
      notice: null,
    };
    const newcomer: Player = {
      id: "p4",
      slot: 3,
      nickname: "Lee",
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
    ).toBe("Lee a rejoint le salon.");

    expect(
      describeRoomStateChange(room, {
        ...room,
        players: room.players.slice(0, 2),
      }),
    ).toBe("Jo a quitté le salon.");

    const disconnectedRoom = {
      ...room,
      players: room.players.map((player) =>
        player.id === "p2" ? { ...player, connected: false } : player,
      ),
    };

    expect(describeRoomStateChange(disconnectedRoom, room)).toBe(
      "Sam s’est reconnecté.",
    );
  });
});
