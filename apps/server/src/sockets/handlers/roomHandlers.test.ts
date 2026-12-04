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
  payload: any,
  ack: (response: any) => void,
) => void | Promise<void>;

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
    emit: async (event: EventName, payload: any = {}) => {
      const handler = handlers.get(event);
      if (!handler) throw new Error(`No handler registered for ${event}`);
      let response: any;
      await handler(payload, (value) => {
        response = value;
      });
      return response;
    },
  };
}

describe("registerRoomHandlers", () => {
  it("creates a room for the console and records its code", async () => {
    const manager = new RoomManager();
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);

    const response = await emit("room:create");

    expect(response.ok).toBe(true);
    expect(response.data.code).toBe(socket.data.roomCode);
    expect(manager.get(response.data.code)?.consoleSocketId).toBe(socket.id);
  });

  it("rejects room creation from a pad", async () => {
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, new RoomManager());

    expect(await emit("room:create")).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });

  it("joins a room and lets the pad leave it", async () => {
    const room = {
      code: "ABCDE",
      addPlayer: vi.fn(() => ({ id: "player-1", slot: 0, token: "token-1" })),
      reconnectPlayer: vi.fn(),
      removePlayer: vi.fn(),
      toRoomState: vi.fn(() => ({ players: [] })),
    };
    const manager = { get: vi.fn(() => room) } as unknown as RoomManager;
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, manager);
    const payload = {
      code: room.code,
      nickname: "Alex",
      avatarId: "avatar-01",
      a11y: { largeText: false, reduceFlashing: false, noVibration: false },
    };

    const joined = await emit("room:join", payload);

    expect(joined.ok).toBe(true);
    expect(socket.data.roomCode).toBe(room.code);
    expect(socket.data.playerId).toBe(joined.data.playerId);
    expect(room.addPlayer).toHaveBeenCalledWith(
      payload.nickname,
      payload.avatarId,
      payload.a11y,
      socket.id,
    );

    expect(await emit("room:leave")).toMatchObject({ ok: true });
    expect(room.removePlayer).toHaveBeenCalledWith("player-1");
  });

  it("reports missing rooms when joining", async () => {
    const { socket, emit } = makeSocket("pad");
    registerRoomHandlers({} as never, socket as never, new RoomManager());

    expect(
      await emit("room:join", {
        code: "ABCDE",
        nickname: "Alex",
        avatarId: "avatar-01",
        a11y: { largeText: false, reduceFlashing: false, noVibration: false },
      }),
    ).toMatchObject({ ok: false, error: { code: "ROOM_NOT_FOUND" } });
  });

  it("resumes and closes a console room", async () => {
    const manager = new RoomManager();
    const room = manager.create("old-console");
    room.handleConsoleDisconnect();
    const { socket, emit } = makeSocket("console");
    registerRoomHandlers({} as never, socket as never, manager);

    expect(
      await emit("room:resume", {
        code: room.code,
        consoleToken: room.consoleToken,
      }),
    ).toMatchObject({ ok: true });
    expect(room.consoleSocketId).toBe(socket.id);
    socket.data.roomCode = room.code;
    expect(await emit("room:close")).toMatchObject({ ok: true });
    expect(manager.get(room.code)).toBeUndefined();
    manager.closeAll();
  });
});
