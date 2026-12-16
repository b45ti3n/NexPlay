import { afterEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "../storage";
import { ack, flush, nack, socketFactory } from "../testing/fakeClientSocket";
import { A11Y, CODE, player, roomState, TOKEN } from "../testing/fixtures";
import { LAYOUT } from "../testing/layout";
import { PadSession } from "./padSession";
import { padStorage } from "./padStorage";

const PROFILE = {
  nickname: "Alex",
  avatarId: "avatar-01" as const,
  a11y: A11Y,
};

const joinAck = (rev = 1) =>
  ack({
    playerId: "p_ab12",
    token: TOKEN,
    slot: 0,
    state: roomState({ rev, players: [player()] }),
    layout: null,
    layoutRev: 0,
  });

function setup({ saved = false } = {}) {
  const factory = socketFactory();
  const storage = padStorage(memoryStorage());
  if (saved) storage.save(CODE, { ...PROFILE, token: TOKEN });
  const session = new PadSession(CODE, {
    createSocket: factory.createSocket,
    storage,
  });
  return { session, storage, ...factory };
}

async function joined() {
  const ctx = setup();
  const pending = ctx.session.join({ ...PROFILE, nickname: "  Alex " });
  ctx.last().respond("room:join", () => joinAck());
  const result = await pending;
  return { ...ctx, result, socket: ctx.last() };
}

describe("PadSession.join", () => {
  it("checks the nickname locally before connecting", async () => {
    const { session, sockets } = setup();

    const result = await session.join({ ...PROFILE, nickname: "<b>" });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "NICKNAME_INVALID" },
    });
    expect(sockets).toHaveLength(0);
    expect(session.store.get()).toMatchObject({
      kind: "form",
      error: { code: "NICKNAME_INVALID" },
    });
  });

  it("sends room:join without token and stores the seat", async () => {
    const { session, storage, socket, result } = await joined();

    expect(result.ok).toBe(true);
    expect(socket.requests("room:join")).toEqual([
      { code: CODE, nickname: "Alex", avatarId: "avatar-01", a11y: A11Y },
    ]);
    expect(storage.load(CODE)).toEqual({ ...PROFILE, token: TOKEN });
    expect(session.store.get()).toMatchObject({
      kind: "joined",
      playerId: "p_ab12",
      link: "online",
    });
  });

  it("returns to the form with the server error", async () => {
    const { session, last } = setup();
    const pending = session.join(PROFILE);
    last().respond("room:join", () => nack("NICKNAME_TAKEN"));

    expect(await pending).toMatchObject({ ok: false });
    expect(session.store.get()).toMatchObject({
      kind: "form",
      submitting: false,
      error: { code: "NICKNAME_TAKEN" },
      profile: PROFILE,
    });
    expect(last().connected).toBe(false);
  });
});

describe("reconnection (§11)", () => {
  it("reclaims the stored seat on start, with token and profile", async () => {
    const { session, last } = setup({ saved: true });

    const pending = session.start();
    expect(session.store.get()).toEqual({ kind: "rejoining" });
    last().respond("room:join", () => joinAck());
    await pending;
    await flush();

    expect(last().requests("room:join")).toEqual([
      { code: CODE, ...PROFILE, token: TOKEN },
    ]);
    expect(session.store.get()).toMatchObject({ kind: "joined" });
  });

  it("sends room:join with the token on every reconnection", async () => {
    const { session, socket } = await joined();

    socket.drop();
    expect(session.store.get()).toMatchObject({ link: "reconnecting" });
    socket.serverConnect();
    await flush();

    expect(socket.requests("room:join")).toHaveLength(2);
    expect(socket.requests("room:join")[1]).toMatchObject({ token: TOKEN });
    expect(session.store.get()).toMatchObject({
      kind: "joined",
      link: "online",
    });
  });

  it("an expired seat goes back to the prefilled form", async () => {
    const { session, storage, last } = setup({ saved: true });

    const pending = session.start();
    last().respond("room:join", () => nack("UNKNOWN_TOKEN"));
    await pending;
    await flush();

    expect(storage.load(CODE)).toBeNull();
    expect(session.store.get()).toMatchObject({
      kind: "form",
      error: { code: "UNKNOWN_TOKEN" },
      profile: PROFILE,
    });
  });
});

describe("end of the seat", () => {
  it("room:closed ends the session and forgets the seat", async () => {
    const { session, storage, socket } = await joined();

    socket.serverEmit("room:closed", { reason: "bye" });

    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "closed",
    });
    expect(storage.load(CODE)).toBeNull();
    expect(socket.connected).toBe(false);
  });

  it("REPLACED ends the session but keeps the seat for the other tab", async () => {
    const { session, storage, socket } = await joined();

    socket.serverEmit("error", { code: "REPLACED", message: "replaced" });

    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "replaced",
    });
    expect(storage.load(CODE)).not.toBeNull();
    expect(socket.active).toBe(false);
  });

  it("leave sends room:leave and forgets the seat", async () => {
    const { session, storage, socket } = await joined();
    socket.respond("room:leave", () => ack({}));

    await session.leave();

    expect(socket.requests("room:leave")).toEqual([{}]);
    expect(storage.load(CODE)).toBeNull();
    expect(session.store.get()).toMatchObject({
      kind: "ended",
      reason: "left",
    });
  });

  it("applies newer room:state snapshots while joined", async () => {
    const { session, socket } = await joined();

    socket.serverEmit("room:state", roomState({ rev: 5 }));
    socket.serverEmit("room:state", roomState({ rev: 2 }));

    expect(session.store.get()).toMatchObject({ room: { rev: 5 } });
  });
});

describe("controller layout (§8)", () => {
  it("keeps the layout of the join ack, then newer pad:layout events", async () => {
    const { session, socket } = await joined();
    expect(session.store.get()).toMatchObject({ layout: null, layoutRev: 0 });

    socket.serverEmit("pad:layout", { layout: LAYOUT, layoutRev: 2 });
    socket.serverEmit("pad:layout", {
      layout: { ...LAYOUT, title: "Old" },
      layoutRev: 1,
    });

    expect(session.store.get()).toMatchObject({
      layout: { title: "Test controller" },
      layoutRev: 2,
    });
  });
});

describe("PadSession.sendInput (§9)", () => {
  afterEach(() => vi.useRealTimers());

  it("adds lr, an increasing seq and the phone's clock", async () => {
    const { session, socket } = await joined();
    socket.serverEmit("pad:layout", { layout: LAYOUT, layoutRev: 3 });
    vi.useFakeTimers({ now: 7_000 });

    expect(session.sendInput({ type: "button", c: "a", state: "down" })).toBe(
      true,
    );
    session.sendInput({ type: "button", c: "a", state: "up" });

    expect(socket.requests("input")).toEqual([
      { type: "button", c: "a", state: "down", lr: 3, seq: 0, t: 7_000 },
      { type: "button", c: "a", state: "up", lr: 3, seq: 1, t: 7_000 },
    ]);
  });

  it("sends nothing without a layout or while offline", async () => {
    const { session, socket } = await joined();
    const press = { type: "button", c: "a", state: "down" } as const;

    expect(session.sendInput(press)).toBe(false);
    socket.serverEmit("pad:layout", { layout: LAYOUT, layoutRev: 1 });
    socket.drop();
    expect(session.sendInput(press)).toBe(false);
    expect(socket.requests("input")).toEqual([]);
  });
});

describe("latency (§10)", () => {
  it("pings while connected and stops when the session is disposed", async () => {
    const { session, socket } = await joined();
    socket.respond("rtt:ping", () => ack({ st: 0 }));

    expect(socket.requests("rtt:ping").length).toBeGreaterThan(0);
    session.dispose();
    expect(session.latency.get().status).toBe("offline");
  });
});
