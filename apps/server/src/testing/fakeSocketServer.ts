import type { ClientRole } from "@nexplay/protocol";
import { registerHostHandlers } from "../sockets/handlers/hostHandlers";
import { registerInputHandlers } from "../sockets/handlers/inputhandlers";
import { registerLatencyHandlers } from "../sockets/handlers/latencyHandlers";
import { registerPadHandlers } from "../sockets/handlers/padHandlers";
import { registerRoomHandlers } from "../sockets/handlers/roomHandlers";
import { registerSystemHandlers } from "../sockets/handlers/systemHandlers";
import type { SocketData } from "../sockets/types";
import type { GameLookup } from "../store/room";
import { RoomManager } from "../store/roomManager";

type Listener = (...args: unknown[]) => void;

/** What a client socket received, in order: server events and acks. */
export type Received =
  | { kind: "event"; event: string; payload: unknown }
  | { kind: "ack"; event: string; response: unknown };

/** In-memory stand-in for a server-side Socket.IO socket. */
export class FakeSocket {
  readonly data: SocketData;
  readonly rooms = new Set<string>();
  readonly received: Received[] = [];
  connected = true;
  private readonly listeners = new Map<string, Listener>();
  private readonly anyListeners: Listener[] = [];

  constructor(
    readonly id: string,
    role: ClientRole,
    private readonly server: FakeSocketServer,
  ) {
    this.data = { role };
    // Like Socket.IO, every socket is in a room named after its id.
    this.rooms.add(id);
  }

  // --- server-side Socket API used by the handlers ---
  on(event: string, listener: Listener) {
    this.listeners.set(event, listener);
  }
  onAny(listener: Listener) {
    this.anyListeners.push(listener);
  }
  join(room: string) {
    this.rooms.add(room);
  }
  leave(room: string) {
    this.rooms.delete(room);
  }
  emit(event: string, payload: unknown) {
    this.received.push({ kind: "event", event, payload });
  }
  /** Mirrors Socket.IO: rooms are left before "disconnect" fires. */
  disconnect(_close?: boolean) {
    if (!this.connected) return;
    this.connected = false;
    this.rooms.clear();
    this.server.sockets.delete(this.id);
    this.listeners.get("disconnect")?.("server namespace disconnect");
  }

  // --- client-side helpers for tests ---
  /** Sends an event with an ack and resolves with the ack response. */
  async request(event: string, ...args: unknown[]): Promise<unknown> {
    let response: unknown;
    this.deliver(event, [
      ...args,
      (value: unknown) => {
        response = value;
        this.received.push({ kind: "ack", event, response: value });
      },
    ]);
    await flushMicrotasks();
    return response;
  }
  /** Sends an event without ack. */
  async send(event: string, ...args: unknown[]) {
    this.deliver(event, args);
    await flushMicrotasks();
  }
  /** Client-side network loss. */
  async drop() {
    this.disconnect();
    await flushMicrotasks();
  }
  eventsNamed(event: string): unknown[] {
    return this.received
      .filter((r) => r.kind === "event" && r.event === event)
      .map((r) => (r.kind === "event" ? r.payload : undefined));
  }

  private deliver(event: string, args: unknown[]) {
    for (const listener of this.anyListeners) listener(event, ...args);
    this.listeners.get(event)?.(...args);
  }
}

/** In-memory stand-in for the Socket.IO server, with the real handlers. */
export class FakeSocketServer {
  readonly sockets = new Map<string, FakeSocket>();
  readonly roomManager: RoomManager;
  private nextId = 0;

  constructor(private readonly games: GameLookup = testGames) {
    this.roomManager = new RoomManager(this.asIo());
  }

  connect(role: ClientRole): FakeSocket {
    const socket = new FakeSocket(`${role}-${this.nextId++}`, role, this);
    this.sockets.set(socket.id, socket);
    registerSystemHandlers(socket as never, this.roomManager);
    registerRoomHandlers(this.asIo(), socket as never, this.roomManager);
    registerLatencyHandlers(socket as never, this.roomManager);
    registerPadHandlers(this.asIo(), socket as never, this.roomManager);
    registerInputHandlers(this.asIo(), socket as never, this.roomManager);
    registerHostHandlers(socket as never, this.roomManager, this.games);
    return socket;
  }

  private inRoom(room: string) {
    return [...this.sockets.values()].filter((s) => s.rooms.has(room));
  }

  private asIo(): never {
    const broadcast = (room: string) => ({
      emit: (event: string, payload: unknown) => {
        for (const s of this.inRoom(room)) s.emit(event, payload);
      },
      disconnectSockets: (close?: boolean) => {
        for (const s of this.inRoom(room)) s.disconnect(close);
      },
    });
    return {
      sockets: { sockets: this.sockets },
      to: broadcast,
      in: broadcast,
    } as never;
  }
}

/** A tiny catalog: a solo game and a 2-to-3-player game. */
export const testGames: GameLookup = {
  get: (id) =>
    ({
      solo: { id: "solo", players: { min: 1, max: 4 } },
      duo: { id: "duo", players: { min: 2, max: 3 } },
    })[id],
};

export async function flushMicrotasks() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

export const a11y = {
  largeText: false,
  reduceFlashing: false,
  noVibration: false,
};

export const joinPayload = (
  code: string,
  nickname = "Alex",
  token?: string,
) => ({
  code,
  nickname,
  avatarId: "avatar-01",
  a11y,
  ...(token ? { token } : {}),
});

/** A layout with one of each component, already parsed (defaults set). */
export const testLayout = {
  title: "Test controller",
  orientation: "any",
  components: [
    {
      type: "button",
      id: "a",
      label: "A",
      zone: "right",
      variant: "primary",
      size: "md",
    },
    {
      type: "dpad",
      id: "pad4",
      label: "Move",
      directions: 4,
      zone: "left",
      variant: "neutral",
      size: "md",
    },
    {
      type: "joystick",
      id: "stick",
      label: "Stick",
      zone: "left",
      variant: "neutral",
      size: "md",
    },
    {
      type: "text",
      id: "answer",
      label: "Answer",
      maxLength: 5,
      submitLabel: "Send",
      zone: "center",
      variant: "neutral",
      size: "md",
    },
    {
      type: "choice",
      id: "vote",
      label: "Vote",
      options: [
        { id: "x", label: "X" },
        { id: "y", label: "Y" },
        { id: "z", label: "Z" },
      ],
      min: 1,
      max: 2,
      submitLabel: "Vote",
      zone: "center",
      variant: "neutral",
      size: "md",
    },
  ],
} as const;

type AckLike = { ok: boolean; data: Record<string, unknown> };

/** A server with a room and its console, ready for pads to join. */
export async function roomWithConsole() {
  const server = new FakeSocketServer();
  const consoleSocket = server.connect("console");
  const created = (await consoleSocket.request("room:create", {})) as AckLike;
  const code = created.data.code as string;
  const room = server.roomManager.get(code);
  if (!room) throw new Error("room not created");
  const consoleToken = created.data.consoleToken as string;

  const joinPad = async (nickname = "Alex", token?: string) => {
    const pad = server.connect("pad");
    const response = (await pad.request(
      "room:join",
      joinPayload(code, nickname, token),
    )) as AckLike;
    return {
      pad,
      response,
      playerId: response.data.playerId as string,
      token: response.data.token as string,
    };
  };
  return { server, consoleSocket, room, code, consoleToken, joinPad };
}
