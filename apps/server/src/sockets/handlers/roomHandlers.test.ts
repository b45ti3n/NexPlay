import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type FakeSocket,
  FakeSocketServer,
  joinPayload,
} from "../../testing/fakeSocketServer";

type AckResponse = {
  ok: boolean;
  data: Record<string, unknown>;
  error?: { code: string; message: string; details?: unknown };
};

const request = (socket: FakeSocket, event: string, payload: unknown = {}) =>
  socket.request(event, payload) as Promise<AckResponse>;

let server: FakeSocketServer;

async function createRoom() {
  server = new FakeSocketServer();
  const consoleSocket = server.connect("console");
  const created = await request(consoleSocket, "room:create");
  const code = created.data.code as string;
  const room = server.roomManager.get(code);
  if (!room) throw new Error("room not created");
  return { consoleSocket, created, code, room };
}

async function join(code: string, nickname = "Alex", token?: string) {
  const pad = server.connect("pad");
  const response = await request(
    pad,
    "room:join",
    joinPayload(code, nickname, token),
  );
  return { pad, response };
}

afterEach(() => server?.roomManager.closeAll());

describe("room:create", () => {
  it("creates a room and puts the console in it", async () => {
    const { consoleSocket, created, code, room } = await createRoom();

    expect(created.ok).toBe(true);
    expect(created.data.consoleToken).toBe(room.consoleToken);
    expect(created.data.state).toMatchObject({ code, rev: 0, players: [] });
    expect(consoleSocket.data.roomCode).toBe(code);
    expect(consoleSocket.rooms.has(code)).toBe(true);
  });

  it("rejects pads and a second room for the same connection", async () => {
    const { consoleSocket } = await createRoom();
    const pad = server.connect("pad");

    expect(await request(pad, "room:create")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
    expect(await request(consoleSocket, "room:create")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });
});

describe("room:join", () => {
  it("joins with a case-insensitive code and a trimmed nickname", async () => {
    const { code } = await createRoom();

    const { pad, response } = await join(code.toLowerCase(), "  Alex  ");

    expect(response.ok).toBe(true);
    expect(response.data).toMatchObject({
      layout: null,
      layoutRev: 0,
      slot: 0,
    });
    expect(response.data.playerId).toMatch(/^p_/);
    expect(response.data.token).toBeTruthy();
    expect(response.data.state).toMatchObject({
      rev: 1,
      hostId: response.data.playerId,
      players: [{ nickname: "Alex", isHost: true, connected: true }],
    });
    expect(pad.data).toMatchObject({
      roomCode: code,
      playerId: response.data.playerId,
    });
    expect(pad.rooms.has(code)).toBe(true);
  });

  it("sends the ack first, then room:state to the console and the pads", async () => {
    const { consoleSocket, code } = await createRoom();

    const { pad, response } = await join(code);

    expect(pad.received.map((r) => `${r.kind}:${r.event}`)).toEqual([
      "ack:room:join",
      "event:room:state",
    ]);
    const [state] = consoleSocket.eventsNamed("room:state");
    expect(state).toEqual(response.data.state);
  });

  it("returns protocol errors", async () => {
    const { code, room } = await createRoom();
    const consoleSocket = server.connect("console");
    await join(code, "Alex");

    expect(
      await request(consoleSocket, "room:join", joinPayload(code)),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
    expect((await join("ZZZZZ")).response).toMatchObject({
      ok: false,
      error: { code: "ROOM_NOT_FOUND" },
    });
    expect((await join(code, "alex")).response).toMatchObject({
      ok: false,
      error: { code: "NICKNAME_TAKEN" },
    });
    expect((await join(code, "<script>")).response).toMatchObject({
      ok: false,
      error: { code: "NICKNAME_INVALID" },
    });
    for (const name of ["B", "C", "D"]) await join(code, name);
    expect(room.players.size).toBe(4);
    expect((await join(code, "Eve")).response).toMatchObject({
      ok: false,
      error: { code: "ROOM_FULL" },
    });
  });

  it("refuses a second seat for the same connection", async () => {
    const { code } = await createRoom();
    const { pad } = await join(code);

    expect(
      await request(pad, "room:join", joinPayload(code, "Other")),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
  });

  it("reclaims a seat with its token after a disconnection", async () => {
    const { consoleSocket, code } = await createRoom();
    const { pad, response } = await join(code);
    const token = response.data.token as string;

    await pad.drop();
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      players: [{ connected: false }],
    });

    expect((await join(code, "Alex", "x".repeat(22))).response).toMatchObject({
      ok: false,
      error: { code: "UNKNOWN_TOKEN" },
    });
    const { pad: newPad, response: resumed } = await join(code, "Alex", token);
    expect(resumed).toMatchObject({
      ok: true,
      data: { playerId: response.data.playerId, token },
    });
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      players: [{ connected: true }],
    });
    expect(newPad.eventsNamed("error")).toEqual([]);
  });

  it("sends REPLACED to the socket that held the seat", async () => {
    const { code, room } = await createRoom();
    const { pad: oldPad, response } = await join(code);
    const token = response.data.token as string;

    const { pad: newPad } = await join(code, "Alex", token);

    expect(oldPad.eventsNamed("error")).toEqual([
      expect.objectContaining({ code: "REPLACED" }),
    ]);
    expect(oldPad.connected).toBe(false);
    const seat = room.players.get(response.data.playerId as string);
    expect(seat).toMatchObject({ connected: true, socketId: newPad.id });
  });
});

describe("room:leave", () => {
  it("frees the seat, passes the host role and leaves the socket room", async () => {
    const { consoleSocket, code, room } = await createRoom();
    const { pad: host } = await join(code, "Host");
    const { response: second } = await join(code, "Second");

    expect(await request(host, "room:leave")).toEqual({ ok: true, data: {} });

    expect(room.players.size).toBe(1);
    expect(room.hostId).toBe(second.data.playerId);
    expect(host.data.roomCode).toBeUndefined();
    expect(host.rooms.has(code)).toBe(false);
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      hostId: second.data.playerId,
      players: [{ nickname: "Second", isHost: true }],
    });
  });

  it("is refused to consoles and to pads without a seat", async () => {
    const { consoleSocket } = await createRoom();
    const pad = server.connect("pad");

    for (const socket of [consoleSocket, pad]) {
      expect(await request(socket, "room:leave")).toMatchObject({
        ok: false,
        error: { code: "NOT_ALLOWED" },
      });
    }
  });
});

describe("room:resume", () => {
  it("rejects a bad token even while the console is connected", async () => {
    const { code } = await createRoom();
    const intruder = server.connect("console");

    expect(
      await request(intruder, "room:resume", {
        code,
        consoleToken: "x".repeat(22),
      }),
    ).toMatchObject({ ok: false, error: { code: "UNKNOWN_TOKEN" } });
    expect(intruder.rooms.has(code)).toBe(false);
  });

  it("resumes after a reload: state, socket room, and room:close work", async () => {
    const { consoleSocket, created, code, room } = await createRoom();
    await consoleSocket.drop();

    const reloaded = server.connect("console");
    const resumed = await request(reloaded, "room:resume", {
      code: code.toLowerCase(),
      consoleToken: created.data.consoleToken,
    });

    expect(resumed).toMatchObject({ ok: true, data: { state: { code } } });
    expect(room.consoleSocketId).toBe(reloaded.id);
    expect(room.consoleConnected).toBe(true);
    expect(reloaded.rooms.has(code)).toBe(true);
    expect(await request(reloaded, "room:close")).toEqual({
      ok: true,
      data: {},
    });
  });

  it("sends REPLACED to the console that held the room", async () => {
    const { consoleSocket, created, code } = await createRoom();
    const second = server.connect("console");

    await request(second, "room:resume", {
      code,
      consoleToken: created.data.consoleToken,
    });

    expect(consoleSocket.eventsNamed("error")).toEqual([
      expect.objectContaining({ code: "REPLACED" }),
    ]);
    expect(consoleSocket.connected).toBe(false);
    expect(server.roomManager.get(code)?.consoleConnected).toBe(true);
  });

  it("returns ROOM_NOT_FOUND and refuses pads", async () => {
    const { created, code } = await createRoom();
    const other = server.connect("console");
    const pad = server.connect("pad");
    const consoleToken = created.data.consoleToken;

    expect(
      await request(other, "room:resume", { code: "ZZZZZ", consoleToken }),
    ).toMatchObject({ ok: false, error: { code: "ROOM_NOT_FOUND" } });
    expect(
      await request(pad, "room:resume", { code, consoleToken }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
  });
});

describe("room:close", () => {
  it("acks, then sends room:closed to everyone and disconnects them", async () => {
    const { consoleSocket, code } = await createRoom();
    const { pad } = await join(code);

    const closed = await request(consoleSocket, "room:close");

    expect(closed).toEqual({ ok: true, data: {} });
    expect(consoleSocket.received.slice(-2)).toEqual([
      { kind: "ack", event: "room:close", response: { ok: true, data: {} } },
      {
        kind: "event",
        event: "room:closed",
        payload: { reason: "The console closed the room." },
      },
    ]);
    expect(pad.eventsNamed("room:closed")).toHaveLength(1);
    expect(consoleSocket.connected).toBe(false);
    expect(pad.connected).toBe(false);
    expect(server.roomManager.get(code)).toBeUndefined();
  });

  it("is refused to pads and to consoles without a room", async () => {
    await createRoom();
    const pad = server.connect("pad");
    const otherConsole = server.connect("console");

    for (const socket of [pad, otherConsole]) {
      expect(await request(socket, "room:close")).toMatchObject({
        ok: false,
        error: { code: "NOT_ALLOWED" },
      });
    }
  });
});

describe("unexpected errors", () => {
  it("are answered with INVALID_MESSAGE", async () => {
    const { code, room } = await createRoom();
    vi.spyOn(room, "addPlayer").mockImplementation(() => {
      throw new Error("unexpected");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect((await join(code)).response).toMatchObject({
      ok: false,
      error: { code: "INVALID_MESSAGE" },
    });
    vi.restoreAllMocks();
  });
});
