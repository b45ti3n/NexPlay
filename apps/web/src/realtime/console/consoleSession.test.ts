import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "../storage";
import { ack, flush, nack, socketFactory } from "../testing/fakeClientSocket";
import { CODE, player, roomState, TOKEN } from "../testing/fixtures";
import { LAYOUT } from "../testing/layout";
import { ConsoleSession } from "./consoleSession";
import { consoleStorage } from "./consoleStorage";

function setup({
  storedToken,
  onConnect,
}: {
  storedToken?: string;
  onConnect?: Error;
} = {}) {
  const factory = socketFactory(onConnect);
  const storage = consoleStorage(memoryStorage());
  if (storedToken) storage.save(CODE, storedToken);
  const session = new ConsoleSession({
    createSocket: factory.createSocket,
    storage,
  });
  return { session, storage, ...factory };
}

async function createdRoom() {
  const ctx = setup();
  const pending = ctx.session.createRoom();
  ctx
    .last()
    .respond("room:create", () =>
      ack({ code: CODE, consoleToken: TOKEN, state: roomState() }),
    );
  const result = await pending;
  return { ...ctx, result, socket: ctx.last() };
}

afterEach(() => vi.restoreAllMocks());

describe("ConsoleSession.createRoom", () => {
  it("connects, sends room:create {} and keeps the console token", async () => {
    const { session, storage, socket, result } = await createdRoom();

    expect(result).toEqual({ ok: true, data: CODE });
    expect(socket.requests("room:create")).toEqual([{}]);
    expect(storage.load(CODE)).toBe(TOKEN);
    expect(session.store.get()).toMatchObject({
      kind: "active",
      link: "online",
      room: { code: CODE },
    });
  });

  it("reports a refused handshake with its protocol code", async () => {
    const refusal = Object.assign(new Error("VERSION_MISMATCH"), {
      data: { code: "VERSION_MISMATCH", message: "Protocol version mismatch." },
    });
    const { session, last } = setup({ onConnect: refusal });

    expect(await session.createRoom()).toMatchObject({
      ok: false,
      error: { code: "VERSION_MISMATCH" },
    });
    expect(last().requests("room:create")).toEqual([]);
    expect(session.store.get()).toMatchObject({
      kind: "idle",
      error: { code: "VERSION_MISMATCH" },
    });
  });

  it("reports a network failure as CONNECTION_FAILED", async () => {
    const { session } = setup({ onConnect: new Error("websocket error") });

    expect(await session.createRoom()).toMatchObject({
      ok: false,
      error: { code: "CONNECTION_FAILED" },
    });
  });

  it("fails with TIMEOUT when the server never acks", async () => {
    const { session, last } = setup();

    const result = await session.createRoom();

    expect(result).toMatchObject({ ok: false, error: { code: "TIMEOUT" } });
    expect(last().connected).toBe(false);
  });
});

describe("room:state", () => {
  it("applies newer snapshots and ignores older ones or other rooms", async () => {
    const { session, socket } = await createdRoom();
    const roomOf = () => {
      const state = session.store.get();
      return state.kind === "active" ? state.room : null;
    };

    socket.serverEmit("room:state", roomState({ rev: 2, players: [player()] }));
    expect(roomOf()?.rev).toBe(2);
    socket.serverEmit("room:state", roomState({ rev: 1 }));
    expect(roomOf()?.rev).toBe(2);
    socket.serverEmit("room:state", roomState({ rev: 9, code: "ZZZZZ" }));
    expect(roomOf()?.rev).toBe(2);
  });

  it("drops a payload that does not match the protocol schema", async () => {
    const { session, socket } = await createdRoom();
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    socket.serverEmit("room:state", { rev: 5, code: CODE });

    expect(logged).toHaveBeenCalled();
    expect(session.store.get()).toMatchObject({ room: { rev: 0 } });
  });
});

describe("reconnection (§11)", () => {
  it("sends room:resume on every reconnection", async () => {
    const { session, socket } = await createdRoom();
    socket.respond("room:resume", () => ack({ state: roomState({ rev: 3 }) }));

    socket.drop();
    expect(session.store.get()).toMatchObject({ link: "reconnecting" });

    socket.serverConnect();
    await flush();
    expect(socket.requests("room:resume")).toEqual([
      { code: CODE, consoleToken: TOKEN },
    ]);
    expect(session.store.get()).toMatchObject({
      kind: "active",
      link: "online",
      room: { rev: 3 },
    });
  });

  it("resumes a room after a reload with the stored token", async () => {
    const { session, last } = setup({ storedToken: TOKEN });

    const pending = session.resumeRoom(CODE);
    last().respond("room:resume", () => ack({ state: roomState({ rev: 4 }) }));
    await pending;
    await flush();

    expect(last().requests("room:resume")).toEqual([
      { code: CODE, consoleToken: TOKEN },
    ]);
    expect(session.store.get()).toMatchObject({
      kind: "active",
      room: { rev: 4 },
    });
  });

  it("does not connect when no token is stored for the room", async () => {
    const { session, sockets } = setup();

    await session.resumeRoom(CODE);

    expect(sockets).toHaveLength(0);
    expect(session.store.get()).toMatchObject({
      kind: "idle",
      error: { code: "UNKNOWN_TOKEN" },
    });
  });

  it("ends as lost and forgets the token when the resume is refused", async () => {
    const { session, storage, last } = setup({ storedToken: TOKEN });

    const pending = session.resumeRoom(CODE);
    last().respond("room:resume", () => nack("ROOM_NOT_FOUND"));
    await pending;
    await flush();

    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "lost",
      error: { code: "ROOM_NOT_FOUND" },
    });
    expect(storage.load(CODE)).toBeNull();
    expect(last().connected).toBe(false);
  });
});

describe("end of the room", () => {
  it("room:closed ends the session and forgets the token", async () => {
    const { session, storage, socket } = await createdRoom();

    socket.serverEmit("room:closed", { reason: "idle" });

    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "closed",
      room: { code: CODE },
    });
    expect(storage.load(CODE)).toBeNull();
    expect(socket.connected).toBe(false);
  });

  it("REPLACED ends the session without reconnecting", async () => {
    const { session, socket } = await createdRoom();

    socket.serverEmit("error", { code: "REPLACED", message: "replaced" });

    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "replaced",
    });
    expect(socket.active).toBe(false);
  });

  it("other async errors become a notice", async () => {
    const { session, socket } = await createdRoom();

    socket.serverEmit("error", { code: "NOT_ALLOWED", message: "not now" });

    expect(session.store.get()).toMatchObject({
      kind: "active",
      notice: { code: "NOT_ALLOWED" },
    });
  });

  it("closeRoom sends room:close and forgets the room", async () => {
    const { session, storage, socket } = await createdRoom();
    socket.respond("room:close", () => ack({}));

    expect(await session.closeRoom()).toEqual({ ok: true, data: undefined });
    expect(socket.requests("room:close")).toEqual([{}]);
    expect(storage.load(CODE)).toBeNull();
    expect(session.store.get()).toEqual({ kind: "idle", error: null });
  });
});

describe("latency (§10)", () => {
  it("measures its own RTT once connected", async () => {
    const { session, socket } = await createdRoom();

    expect(socket.requests("rtt:ping").length).toBeGreaterThan(0);
    expect(session.latency.get().status).not.toBe("offline");
  });

  it("keeps each player's RTT from rtt:report, and forgets it on reset", async () => {
    const { session, socket } = await createdRoom();

    socket.serverEmit("rtt:report", {
      console: 8,
      players: [{ playerId: "p_ab12", rtt: 24 }],
    });
    expect(session.playersLatency.get()).toEqual({
      p_ab12: { rtt: 24, average: 24, samples: [24] },
    });

    session.disconnect();
    expect(session.playersLatency.get()).toEqual({});
    expect(session.latency.get().status).toBe("offline");
  });
});

describe("host commands", () => {
  it("sends host:command and leaves the room as the server last sent it", async () => {
    const { session, socket } = await createdRoom();
    socket.respond("host:command", () => ack({}));
    const before = session.store.get();

    expect(
      await session.hostCommand({ cmd: "selectGame", gameId: "quiz" }),
    ).toEqual({ ok: true, data: undefined });
    expect(socket.requests("host:command")).toEqual([
      { cmd: "selectGame", gameId: "quiz" },
    ]);
    expect(session.store.get()).toBe(before);
  });

  it("returns the server's refusal", async () => {
    const { session, socket } = await createdRoom();
    socket.respond("host:command", () => nack("NOT_ENOUGH_PLAYERS"));

    expect(await session.hostCommand({ cmd: "start" })).toMatchObject({
      ok: false,
      error: { code: "NOT_ENOUGH_PLAYERS" },
    });
  });

  it("fails without a room", async () => {
    const { session } = setup();
    expect(await session.hostCommand({ cmd: "start" })).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });
});

describe("layouts and inputs", () => {
  it("sendLayout sends pad:layout and returns who got it", async () => {
    const { session, socket } = await createdRoom();
    socket.respond("pad:layout", () => ack({ delivered: ["p_ab12"] }));

    expect(await session.sendLayout("all", LAYOUT)).toEqual({
      ok: true,
      data: { delivered: ["p_ab12"] },
    });
    expect(socket.requests("pad:layout")).toEqual([
      { target: "all", layout: LAYOUT },
    ]);
  });

  it("sendLayout fails without a room", async () => {
    const { session } = setup();

    expect(await session.sendLayout("all", LAYOUT)).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });

  it("passes input:event to listeners until they unsubscribe", async () => {
    const { session, socket } = await createdRoom();
    const listener = vi.fn();
    const unsubscribe = session.onInput(listener);
    const event = {
      type: "button",
      c: "a",
      state: "down",
      lr: 1,
      seq: 0,
      t: 1,
      playerId: "p_ab12",
      st: 2,
    };

    socket.serverEmit("input:event", event);
    unsubscribe();
    socket.serverEmit("input:event", event);

    expect(listener).toHaveBeenCalledOnce();
    expect(listener).toHaveBeenCalledWith(event);
  });
});
