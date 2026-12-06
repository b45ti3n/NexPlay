import { expect, test } from "vitest";
import { RoomStateSchema } from "./models/room.js";

test("an empty room can exist before its first player becomes host", () => {
  const state = RoomStateSchema.parse({
    rev: 0,
    code: "ABCDE",
    phase: "lobby",
    hostId: null,
    selectedGameId: null,
    game: null,
    players: [],
    results: null,
    notice: null,
  });

  expect(state.hostId).toBeNull();
});
