import type {
  HostCommand,
  InputEvent,
  PadLayoutAckData,
  PadLayoutSendPayload,
  RoomCode,
  RoomState,
} from "@nexplay/protocol";
import { type ClientError, fail, ok, type Result } from "../errors";
import {
  applyLatencyReport,
  LatencyMonitor,
  type PlayersLatency,
} from "../latency";
import { isNewerRoomState } from "../roomState";
import {
  type NexPlaySocket,
  openConnection,
  request,
  type SocketFactory,
} from "../socket";
import { createStore } from "../store";
import {
  type ConsoleHandlerContext,
  registerConsoleHandlers,
} from "./consoleHandlers";
import {
  type ConsoleEndReason,
  type ConsoleState,
  IDLE_CONSOLE,
} from "./consoleState";
import type { ConsoleStorage } from "./consoleStorage";

type Credentials = { code: RoomCode; consoleToken: string };

export type ConsoleSessionDeps = {
  createSocket: SocketFactory;
  storage: ConsoleStorage;
};

/**
 * The console's connection to its room: `room:create`, `room:resume`,
 * `room:close`, and the reactions to server events (consoleHandlers.ts).
 * The UI reads `store` and calls the commands; it never touches the socket.
 */
export class ConsoleSession {
  readonly store = createStore<ConsoleState>(IDLE_CONSOLE);
  private readonly latencyMonitor = new LatencyMonitor();
  /** The console's own RTT to the server (§10). */
  readonly latency = this.latencyMonitor.store;
  /** Each player's RTT, from the server's `rtt:report`. */
  readonly playersLatency = createStore<PlayersLatency>({});
  private readonly inputListeners = new Set<(event: InputEvent) => void>();
  private socket: NexPlaySocket | null = null;
  private credentials: Credentials | null = null;

  constructor(private readonly deps: ConsoleSessionDeps) {}

  /** Room this session holds or is resuming. */
  get roomCode(): RoomCode | null {
    return this.credentials?.code ?? null;
  }

  async createRoom(): Promise<Result<RoomCode>> {
    this.reset();
    this.store.set({ kind: "pending", code: null });
    const socket = this.openSocket();

    const connected = await openConnection(socket);
    if (socket !== this.socket) return fail({ code: "CONNECTION_FAILED" });
    if (!connected.ok) return this.failToIdle(connected.error);

    const created = await request(socket, "room:create", {});
    if (socket !== this.socket) return fail({ code: "CONNECTION_FAILED" });
    if (!created.ok) return this.failToIdle(created.error);

    const { code, consoleToken, state } = created.data;
    this.credentials = { code, consoleToken };
    this.deps.storage.save(code, consoleToken);
    this.store.set({
      kind: "active",
      room: state,
      link: "online",
      notice: null,
    });
    return ok(code);
  }

  /**
   * Reclaims a room after a reload, with the token stored for `code`. The
   * `room:resume` itself is sent by the `connect` handler, as on reconnection.
   */
  async resumeRoom(code: RoomCode): Promise<void> {
    if (this.credentials?.code === code && this.socket) return;
    const consoleToken = this.deps.storage.load(code);
    if (!consoleToken) {
      this.reset();
      this.store.set({ kind: "idle", error: { code: "UNKNOWN_TOKEN" } });
      return;
    }
    this.reset();
    this.credentials = { code, consoleToken };
    this.store.set({ kind: "pending", code });
    const socket = this.openSocket();
    const connected = await openConnection(socket);
    if (socket === this.socket && !connected.ok) {
      this.failToIdle(connected.error);
    }
  }

  async closeRoom(): Promise<Result<void>> {
    const socket = this.socket;
    const code = this.roomCode;
    if (!socket || !code) return fail({ code: "NOT_ALLOWED" });

    const closed = await request(socket, "room:close", {});
    if (!closed.ok) {
      this.setNotice(closed.error);
      return fail(closed.error);
    }
    this.deps.storage.clear(code);
    this.reset();
    return ok(undefined);
  }

  /**
   * Sends a host command (§7): the console acts as the room's operator. The
   * new phase or selection arrives with the next `room:state`; nothing is
   * changed here before the server agrees.
   */
  async hostCommand(command: HostCommand): Promise<Result<void>> {
    const socket = this.socket;
    if (!socket || this.store.get().kind !== "active") {
      return fail({ code: "NOT_ALLOWED" });
    }
    const sent = await request(socket, "host:command", command);
    return sent.ok ? ok(undefined) : sent;
  }

  /** Sets the controller of all or some players (§8). */
  async sendLayout(
    target: PadLayoutSendPayload["target"],
    layout: PadLayoutSendPayload["layout"],
  ): Promise<Result<PadLayoutAckData>> {
    const socket = this.socket;
    if (!socket || this.store.get().kind !== "active") {
      return fail({ code: "NOT_ALLOWED" });
    }
    return request(socket, "pad:layout", { target, layout });
  }

  /**
   * Calls `listener` for every `input:event`. Inputs are not kept in a store
   * so that frequent inputs never re-render the page. Returns an unsubscribe.
   */
  onInput(listener: (event: InputEvent) => void): () => void {
    this.inputListeners.add(listener);
    return () => this.inputListeners.delete(listener);
  }

  /** Leaves the room screen without closing the room (it can be resumed). */
  disconnect(): void {
    if (!this.socket && !this.credentials) return;
    this.reset();
  }

  // --- internals -----------------------------------------------------------

  private openSocket(): NexPlaySocket {
    const socket = this.deps.createSocket("console");
    this.socket = socket;
    registerConsoleHandlers(socket, this.handlerContext);
    this.latencyMonitor.attach(socket);
    return socket;
  }

  private readonly handlerContext: ConsoleHandlerContext = {
    store: this.store,
    roomCode: () => this.roomCode,
    resume: () => void this.resume(),
    latencyReport: (report) =>
      this.playersLatency.update((current) =>
        applyLatencyReport(current, report),
      ),
    input: (event) => {
      for (const listener of this.inputListeners) listener(event);
    },
    end: (reason, options) => this.end(reason, options),
  };

  /** §11: `room:resume` on every connection once the room is known. */
  private async resume() {
    const socket = this.socket;
    const credentials = this.credentials;
    if (!socket || !credentials) return;

    const resumed = await request(socket, "room:resume", credentials);
    if (socket !== this.socket) return;
    if (resumed.ok) {
      this.applyResumedState(resumed.data.state);
      return;
    }
    if (resumed.error.code === "TIMEOUT") {
      this.setNotice(resumed.error);
      return;
    }
    // ROOM_NOT_FOUND, UNKNOWN_TOKEN…: this screen no longer owns the room.
    this.end("lost", { forget: true, error: resumed.error });
  }

  private applyResumedState(state: RoomState) {
    this.store.update((current) => {
      if (current.kind === "active") {
        return isNewerRoomState(current.room, state)
          ? { ...current, room: state, link: "online" }
          : { ...current, link: "online" };
      }
      return { kind: "active", room: state, link: "online", notice: null };
    });
  }

  private end(
    reason: ConsoleEndReason,
    options: { forget: boolean; error?: ClientError | null },
  ) {
    const code = this.roomCode;
    const current = this.store.get();
    const room = current.kind === "active" ? current.room : null;
    if (options.forget && code) this.deps.storage.clear(code);
    this.reset();
    if (!code) {
      this.store.set({ kind: "idle", error: options.error ?? null });
      return;
    }
    this.store.set({
      kind: "ended",
      reason,
      code,
      room,
      error: options.error ?? null,
    });
  }

  private setNotice(error: ClientError) {
    this.store.update((current) =>
      current.kind === "active" ? { ...current, notice: error } : current,
    );
  }

  private failToIdle<T>(error: ClientError): Result<T> {
    this.reset();
    this.store.set({ kind: "idle", error });
    return fail(error);
  }

  /** Drops the socket and its listeners, and forgets the room in memory. */
  private reset() {
    const socket = this.socket;
    this.socket = null;
    this.credentials = null;
    this.latencyMonitor.stop();
    this.playersLatency.set({});
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }
    this.store.set(IDLE_CONSOLE);
  }
}
