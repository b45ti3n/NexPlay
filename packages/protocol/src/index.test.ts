import { expect, test } from "vitest";
import { LIMITS } from "./constants.js";
import { RttPingPayloadSchema } from "./events/clientToServer.js";
import { RttReportPayloadSchema } from "./events/serverToClient.js";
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

test("rtt:ping carries the client time and, optionally, its last RTT", () => {
  expect(RttPingPayloadSchema.safeParse({ t: 1 }).success).toBe(true);
  expect(RttPingPayloadSchema.safeParse({ t: 1, rtt: 42 }).success).toBe(true);
  expect(RttPingPayloadSchema.safeParse({ t: 1, rtt: -1 }).success).toBe(false);
  expect(
    RttPingPayloadSchema.safeParse({ t: 1, rtt: LIMITS.maxRttMs + 1 }).success,
  ).toBe(false);
  expect(RttPingPayloadSchema.safeParse({}).success).toBe(false);
});

test("rtt:report gives an RTT or null per client", () => {
  expect(
    RttReportPayloadSchema.safeParse({
      console: 12,
      players: [
        { playerId: "p_ab12", rtt: 30 },
        { playerId: "p_cd34", rtt: null },
      ],
    }).success,
  ).toBe(true);
  expect(
    RttReportPayloadSchema.safeParse({ console: null, players: [] }).success,
  ).toBe(true);
  expect(
    RttReportPayloadSchema.safeParse({
      console: 12,
      players: [{ playerId: "p_ab12" }],
    }).success,
  ).toBe(false);
  expect(
    RttReportPayloadSchema.safeParse({ console: -5, players: [] }).success,
  ).toBe(false);
});
