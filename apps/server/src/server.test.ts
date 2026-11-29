import { once } from "node:events";
import type { AddressInfo } from "node:net";
import type {
  Ack,
  ClientToServerEvents,
  RoomCreateAckData,
  RoomJoinAckData,
  RoomJoinPayload,
  RoomResumeAckData,
  ServerToClientEvents,
} from "@nexplay/protocol";
import { io as createClient, type Socket } from "socket.io-client";
import { afterEach, expect, test } from "vitest";
import { createNexPlayServer } from "./server.js";

const server = createNexPlayServer({ idleTimeoutMs: 30_000 });
const clients: Socket<ServerToClientEvents, ClientToServerEvents>[] = [];

async function connectClient(role: "console" | "pad") {
  if (!server.httpServer.listening) {
    server.httpServer.listen(0, "127.0.0.1");
    await once(server.httpServer, "listening");
  }
  const address = server.httpServer.address() as AddressInfo;
  const client = createClient(`http://127.0.0.1:${address.port}`, {
    transports: ["websocket"],
    auth: { v: 1, role },
  }) as Socket<ServerToClientEvents, ClientToServerEvents>;
  clients.push(client);
  await new Promise<void>((resolve, reject) => {
    client.once("connect", resolve);
    client.once("connect_error", reject);
  });
  return client;
}

function createRoom(
  client: Socket<ServerToClientEvents, ClientToServerEvents>,
) {
  return new Promise<Ack<RoomCreateAckData>>((resolve) => {
    client.emit("room:create", {}, resolve);
  });
}

function joinRoom(
  client: Socket<ServerToClientEvents, ClientToServerEvents>,
  payload: RoomJoinPayload,
) {
  return new Promise<Ack<RoomJoinAckData>>((resolve) => {
    client.emit("room:join", payload, resolve);
  });
}

function resumeRoom(
  client: Socket<ServerToClientEvents, ClientToServerEvents>,
  payload: { code: string; consoleToken: string },
) {
  return new Promise<Ack<RoomResumeAckData>>((resolve) => {
    client.emit("room:resume", payload, resolve);
  });
}

afterEach(async () => {
  for (const client of clients.splice(0)) client.disconnect();
  if (server.httpServer.listening) {
    await new Promise<void>((resolve) => server.io.close(() => resolve()));
  }
});

test("creates an empty room, assigns its first player as host, and broadcasts changes", async () => {
  const consoleClient = await connectClient("console");
  const created = await createRoom(consoleClient);
  expect(created.ok).toBe(true);
  if (!created.ok) throw new Error(created.error.message);
  expect(created.data.state.hostId).toBeNull();

  const padClient = await connectClient("pad");
  const nextState = new Promise<
    Parameters<ServerToClientEvents["room:state"]>[0]
  >((resolve) => padClient.once("room:state", resolve));
  const joined = await joinRoom(padClient, {
    code: created.data.code,
    nickname: "Player One",
    avatarId: "avatar-01",
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  });

  expect(joined.ok).toBe(true);
  if (!joined.ok) throw new Error(joined.error.message);
  expect(joined.data.state.hostId).toBe(joined.data.playerId);
  expect(joined.data.state.players[0]?.isHost).toBe(true);
  await expect(nextState).resolves.toMatchObject({
    players: [{ nickname: "Player One", connected: true, isHost: true }],
  });

  const disconnectedState = new Promise<
    Parameters<ServerToClientEvents["room:state"]>[0]
  >((resolve) => consoleClient.once("room:state", resolve));
  padClient.disconnect();
  await expect(disconnectedState).resolves.toMatchObject({
    players: [{ nickname: "Player One", connected: false }],
  });
  const recoveredPlayer = await connectClient("pad");
  const resumedPlayer = await joinRoom(recoveredPlayer, {
    code: created.data.code,
    nickname: "Player One",
    avatarId: "avatar-01",
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
    token: joined.data.token,
  });
  expect(resumedPlayer).toMatchObject({
    ok: true,
    data: { playerId: joined.data.playerId, slot: joined.data.slot },
  });

  const duplicatePlayer = await connectClient("pad");
  const duplicate = await joinRoom(duplicatePlayer, {
    code: created.data.code,
    nickname: "player one",
    avatarId: "avatar-02",
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  });
  expect(duplicate).toMatchObject({
    ok: false,
    error: { code: "NICKNAME_TAKEN" },
  });

  for (const nickname of ["Player Two", "Player Three", "Player Four"]) {
    const client = await connectClient("pad");
    const result = await joinRoom(client, {
      code: created.data.code,
      nickname,
      avatarId: "avatar-02",
      a11y: { largeText: false, reduceFlashing: false, noVibration: false },
    });
    expect(result.ok).toBe(true);
  }
  const fullRoomClient = await connectClient("pad");
  const fullRoom = await joinRoom(fullRoomClient, {
    code: created.data.code,
    nickname: "Player Five",
    avatarId: "avatar-03",
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  });
  expect(fullRoom).toMatchObject({
    ok: false,
    error: { code: "ROOM_FULL" },
  });

  const resumedConsole = await connectClient("console");
  const resumed = await resumeRoom(resumedConsole, {
    code: created.data.code,
    consoleToken: created.data.consoleToken,
  });
  expect(resumed.ok).toBe(true);
  if (!resumed.ok) throw new Error(resumed.error.message);
  expect(resumed.data.state.players).toHaveLength(4);
  expect(resumed.data.state.players[0]?.nickname).toBe("Player One");

  const unknownCode = created.data.code === "ZZZZZ" ? "YYYYY" : "ZZZZZ";
  const unknownRoomClient = await connectClient("pad");
  const unknownRoom = await joinRoom(unknownRoomClient, {
    code: unknownCode,
    nickname: "No Room",
    avatarId: "avatar-04",
    a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  });
  expect(unknownRoom).toMatchObject({
    ok: false,
    error: { code: "ROOM_NOT_FOUND" },
  });

  const leaveState = new Promise<
    Parameters<ServerToClientEvents["room:state"]>[0]
  >((resolve) => resumedConsole.once("room:state", resolve));
  const left = await new Promise<Ack<Record<string, never>>>((resolve) => {
    recoveredPlayer.emit("room:leave", {}, resolve);
  });
  expect(left.ok).toBe(true);
  const stateAfterLeave = await leaveState;
  expect(stateAfterLeave.players).toHaveLength(3);
  expect(stateAfterLeave.players[0]).toMatchObject({
    nickname: "Player Two",
    isHost: true,
  });

  const closed = new Promise<
    Parameters<ServerToClientEvents["room:closed"]>[0]
  >((resolve) => resumedConsole.once("room:closed", resolve));
  const closedAck = await new Promise<Ack<Record<string, never>>>((resolve) => {
    resumedConsole.emit("room:close", {}, resolve);
  });
  expect(closedAck.ok).toBe(true);
  await expect(closed).resolves.toMatchObject({
    reason: "This room is no longer available.",
  });
});
