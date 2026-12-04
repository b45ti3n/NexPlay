import { describe, expect, it, vi } from "vitest";
import { RoomManager } from "../../store/roomManager.js";
import { registerRoomHandlers } from "./roomHandlers.js";

type EventName =
  | "room:create"
  | "room:join"
  | "room:leave"
  | "room:resume"
  | "room:close";
type Handler = (
  payload: unknown,
  ack: (response: unknown) => void,
) => void | Promise<void>;
type AckResponse = {
  ok: boolean;
  data: Record<string, unknown>;
  error?: { code: string };
};

function makeManager() {
  const sockets = new Map<string, { emit: ReturnType<typeof vi.fn> }>();
  const io = { sockets: { sockets } };
  return { manager: new RoomManager(io as never), sockets };
}

function makeSocket(role: "console" | "pad" = "console") {
  const handlers = new Map<EventName, Handler>();
  const socket = {
    id: `${role}-socket`,
    data: { role } as {
      role: "console" | "pad";
      roomCode?: string;
      playerId?: string;
    },
    on: vi.fn((event: EventName, handler: Handler) =>
      handlers.set(event, handler),
    ),
  };
  return {
    socket,
    emit: async (
      event: EventName,
      payload: unknown = {},
    ): Promise<AckResponse> => {
      const handler = handlers.get(event);
      if (!handler) throw new Error(`No handler registered for ${event}`);
      let response: unknown;
      await handler(payload, (value) => {
        response = value;
      });
      return response as AckResponse;
    },
  };
}

const joinPayload = (code: string, nickname = "Alex", token?: string) => ({
  code,
  nickname,
  avatarId: "avatar-01",
  a11y: { largeText: false, reduceFlashing: false, noVibration: false },
  ...(token ? { token } : {}),
});

describe("registerRoomHandlers", () => {
  it("registers each room event", () => {
    const { socket } = makeSocket();
    registerRoomHandlers({} as never, socket as never, makeManager().manager);

    expect(socket.on).toHaveBeenCalledTimes(5);
    expect(socket.on.mock.calls.map(([event]) => event)).toEqual([
      "room:create",
      "room:join",
      "room:leave",
      "room:resume",
      "room:close",
    ]);
  });

  it("creates a room for the console", async () => {
    const { manager } = makeManager();
    const { socket, emit } = makeSocket();
    registerRoomHandlers({} as never, socket as never, manager);

    const response = await emit("room:create");
    const roomCode = response.data.code as string;
    const room = manager.get(roomCode);

    expect(response.ok).toBe(true);
    expect(socket.data.roomCode).toBe(roomCode);
    expect(response.data.consoleToken).toBe(room?.consoleToken);
    expect(response.data.state).toMatchObject({
      code: response.data.code,
      players: [],
    });
  });

  it("rejects room creation from a pad", async () => {
    const { socket, emit } = makeSocket("pad");
    const { manager } = makeManager();
    registerRoomHandlers({} as never, socket as never, manager);

    expect(await emit("room:create")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });

  it("joins, sets socket session data, and leaves", async () => {
    const { manager } = makeManager();
    const room = manager.create("console-socket");
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);

    const joined = await emit("room:join", joinPayload(room.code));

    expect(joined.ok).toBe(true);
    expect(joined.data).toMatchObject({ layout: null, layoutRev: 0, slot: 0 });
    expect(joined.data.playerId).toMatch(/^p_/);
    expect(joined.data.token).toBeTruthy();
    const playerId = joined.data.playerId as string;
    expect(socket.data).toMatchObject({
      roomCode: room.code,
      playerId,
    });
    expect(room.players.get(playerId)?.socketId).toBe(socket.id);

    expect(await emit("room:leave")).toEqual({ ok: true, data: {} });
    expect(room.players.has(playerId)).toBe(false);
    manager.closeAll();
  });

  it("rejects join requests from a console", async () => {
    const { manager } = makeManager();
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);
    expect(await emit("room:join", joinPayload("ABCDE"))).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });

  it("returns ROOM_NOT_FOUND for an unknown join code", async () => {
    const { manager } = makeManager();
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);
    expect(await emit("room:join", joinPayload("ABCDE"))).toMatchObject({
      ok: false,
      error: { code: "ROOM_NOT_FOUND" },
    });
  });

  it.each([
    ["duplicate nickname", "Alex", "NICKNAME_TAKEN"],
    ["room at capacity", "Eve", "ROOM_FULL"],
  ])("returns %s errors", async (caseName, nickname, code) => {
    const { manager } = makeManager();
    const room = manager.create("console-socket");
    if (caseName === "duplicate nickname") {
      room.addPlayer("Alex", "avatar-01", joinPayload(room.code).a11y, "first");
    } else {
      for (let index = 0; index < 4; index++) {
        room.addPlayer(
          `Player${index}`,
          "avatar-01",
          joinPayload(room.code).a11y,
          `socket-${index}`,
        );
      }
    }
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);

    expect(
      await emit("room:join", joinPayload(room.code, nickname)),
    ).toMatchObject({ ok: false, error: { code } });
    manager.closeAll();
  });

  it("maps unexpected join errors to INVALID_MESSAGE", async () => {
    const { manager } = makeManager();
    const room = manager.create("console-socket");
    vi.spyOn(room, "addPlayer").mockImplementation(() => {
      throw new Error("unexpected");
    });
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);
    expect(await emit("room:join", joinPayload(room.code))).toMatchObject({
      ok: false,
      error: { code: "INVALID_MESSAGE" },
    });
    manager.closeAll();
  });

  it("reconnects a player with a valid token and rejects an invalid one", async () => {
    const { manager } = makeManager();
    const room = manager.create("console-socket");
    const player = room.addPlayer(
      "Alex",
      "avatar-01",
      joinPayload(room.code).a11y,
      "old-socket",
    );
    room.handlePlayerDisconnect(player.id);
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);

    const rejected = await emit(
      "room:join",
      joinPayload(room.code, "Alex", "bad-token"),
    );
    expect(rejected).toMatchObject({
      ok: false,
      error: { code: "UNKNOWN_TOKEN" },
    });
    const resumed = await emit(
      "room:join",
      joinPayload(room.code, "Alex", player.token),
    );
    expect(resumed).toMatchObject({
      ok: true,
      data: { playerId: player.id, token: player.token },
    });
    expect(player.socketId).toBe(socket.id);
    expect(player.connected).toBe(true);
    manager.closeAll();
  });

  it("handles leave role, missing session data, and a vanished room", async () => {
    const { manager } = makeManager();
    const { socket: consoleSocket, emit: consoleEmit } = makeSocket("console");
    registerRoomHandlers({} as never, consoleSocket as never, manager);
    expect(await consoleEmit("room:leave")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });

    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);
    expect(await emit("room:leave")).toMatchObject({
      ok: false,
      error: { code: "INVALID_MESSAGE" },
    });
    socket.data.roomCode = "ABCDE";
    socket.data.playerId = "p_missing";
    expect(await emit("room:leave")).toEqual({ ok: true, data: {} });
  });

  it("resumes a disconnected console, reports resume errors, and rejects pads", async () => {
    const { manager } = makeManager();
    const room = manager.create("old-console");
    room.handleConsoleDisconnect();
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);

    expect(
      await emit("room:resume", {
        code: "XXXXX",
        consoleToken: room.consoleToken,
      }),
    ).toMatchObject({ ok: false, error: { code: "ROOM_NOT_FOUND" } });
    expect(
      await emit("room:resume", { code: room.code, consoleToken: "bad-token" }),
    ).toMatchObject({ ok: false, error: { code: "UNKNOWN_TOKEN" } });
    expect(
      (
        await emit("room:resume", {
          code: room.code,
          consoleToken: room.consoleToken,
        })
      ).ok,
    ).toBe(true);
    expect(room.consoleSocketId).toBe(socket.id);

    const { socket: pad, emit: padEmit } = makeSocket("pad");
    registerRoomHandlers({} as never, pad as never, manager);
    expect(
      await padEmit("room:resume", {
        code: room.code,
        consoleToken: room.consoleToken,
      }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
    manager.closeAll();
  });

  it("maps unexpected resume errors to INVALID_MESSAGE", async () => {
    const { manager } = makeManager();
    const room = manager.create("old-console");
    room.handleConsoleDisconnect();
    vi.spyOn(room, "reconnectConsole").mockImplementation(() => {
      throw new Error("unexpected");
    });
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);
    expect(
      await emit("room:resume", {
        code: room.code,
        consoleToken: room.consoleToken,
      }),
    ).toMatchObject({ ok: false, error: { code: "INVALID_MESSAGE" } });
    manager.closeAll();
  });

  it("closes the console room and returns its error codes", async () => {
    const { manager, sockets } = makeManager();
    const room = manager.create("console-socket");
    const consoleEmit = vi.fn();
    sockets.set("console-socket", { emit: consoleEmit });
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);

    expect(await emit("room:close")).toMatchObject({
      ok: false,
      error: { code: "INVALID_MESSAGE" },
    });
    socket.data.roomCode = "XXXXX";
    expect(await emit("room:close")).toMatchObject({
      ok: false,
      error: { code: "ROOM_NOT_FOUND" },
    });
    socket.data.roomCode = room.code;
    expect(await emit("room:close")).toEqual({ ok: true, data: {} });
    expect(manager.get(room.code)).toBeUndefined();
    expect(consoleEmit).toHaveBeenCalledWith("room:closed", {
      reason: undefined,
    });

    const { socket: pad, emit: padEmit } = makeSocket("pad");
    registerRoomHandlers({} as never, pad as never, manager);
    expect(await padEmit("room:close")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });
});
