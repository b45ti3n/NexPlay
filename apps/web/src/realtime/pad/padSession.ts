import {
  type RoomCode,
  type RoomJoinAckData,
  RoomJoinPayloadSchema,
} from "@nexplay/protocol";
import { type ClientError, fail, ok, type Result } from "../errors";
import { LatencyMonitor } from "../latency";
import {
  type NexPlaySocket,
  openConnection,
  request,
  type SocketFactory,
} from "../socket";
import { createStore } from "../store";
import { type PadHandlerContext, registerPadHandlers } from "./padHandlers";
import {
  EMPTY_FORM,
  type InputDraft,
  type PadEndReason,
  type PadState,
  type PlayerProfile,
} from "./padState";
import type { PadStorage } from "./padStorage";

export type PadSessionDeps = {
  createSocket: SocketFactory;
  storage: PadStorage;
};

/** Mirrors the server's validation so form errors show without a round trip. */
function validateJoin(code: RoomCode, profile: PlayerProfile) {
  const parsed = RoomJoinPayloadSchema.safeParse({ code, ...profile });
  if (parsed.success) return ok(parsed.data);
  const nicknameOnly = parsed.error.issues.every(
    (issue) => issue.path[0] === "nickname",
  );
  const error: ClientError = {
    code: nicknameOnly ? "NICKNAME_INVALID" : "INVALID_MESSAGE",
    details: parsed.error.issues,
  };
  return fail(error);
}

/**
 * A phone's seat in one room: `room:join` (new seat, or reclaim with the
 * stored token), `room:leave`, and the reactions to server events
 * (padHandlers.ts). The UI reads `store` and calls the commands.
 */
export class PadSession {
  readonly store = createStore<PadState>(EMPTY_FORM);
  private readonly latencyMonitor = new LatencyMonitor();
  /** This phone's RTT to the server (§10). */
  readonly latency = this.latencyMonitor.store;
  private socket: NexPlaySocket | null = null;
  private lastProfile: PlayerProfile | null = null;
  /** Increases on every input sent by this session (§9). */
  private seq = 0;

  constructor(
    readonly code: RoomCode,
    private readonly deps: PadSessionDeps,
  ) {}

  /** Reclaims the stored seat if there is one, otherwise shows the form. */
  async start(): Promise<void> {
    if (this.socket) return;
    const saved = this.deps.storage.load(this.code);
    if (!saved) {
      this.store.set({ ...EMPTY_FORM, profile: this.lastProfile });
      return;
    }
    this.lastProfile = saved;
    this.store.set({ kind: "rejoining" });
    // The `connect` handler sends the room:join with the token.
    const socket = this.openSocket();
    const connected = await openConnection(socket);
    if (socket === this.socket && !connected.ok) {
      this.end("lost", { forget: false, error: connected.error });
    }
  }

  /** Takes a new seat (no token). */
  async join(profile: PlayerProfile): Promise<Result<void>> {
    const validated = validateJoin(this.code, profile);
    if (!validated.ok) return this.failToForm(profile, validated.error);
    const payload = validated.data;
    this.lastProfile = {
      nickname: payload.nickname,
      avatarId: payload.avatarId,
      a11y: payload.a11y,
    };

    // A seat left from an earlier visit is abandoned: this is a fresh join.
    this.deps.storage.clear(this.code);
    this.teardown();
    this.store.set({ kind: "form", submitting: true, error: null, profile });
    const socket = this.openSocket();

    const connected = await openConnection(socket);
    if (socket !== this.socket) return fail({ code: "CONNECTION_FAILED" });
    if (!connected.ok) return this.failToForm(profile, connected.error);

    const joined = await request(socket, "room:join", payload);
    if (socket !== this.socket) return fail({ code: "CONNECTION_FAILED" });
    if (!joined.ok) return this.failToForm(profile, joined.error);

    this.seat(joined.data, this.lastProfile);
    return ok(undefined);
  }

  async leave(): Promise<Result<void>> {
    const socket = this.socket;
    const left = socket
      ? await request(socket, "room:leave", {})
      : fail<Record<string, never>>({ code: "NOT_ALLOWED" });
    // Leave locally even without an ack: the seat then expires on its own.
    this.end("left", { forget: true });
    return left.ok ? ok(undefined) : fail(left.error);
  }

  /**
   * Sends a player action for the displayed layout (§9): adds the layout
   * revision `lr`, the sequence number `seq` and the phone's clock `t`.
   * Returns false when no input can be sent (not seated, offline, no layout).
   */
  sendInput(draft: InputDraft): boolean {
    const socket = this.socket;
    const current = this.store.get();
    if (!socket?.connected || current.kind !== "joined" || !current.layout) {
      return false;
    }
    socket.emit("input", {
      ...draft,
      lr: current.layoutRev,
      seq: this.seq++,
      t: Date.now(),
    });
    return true;
  }

  /** Back to the form after the session ended. */
  restart(): void {
    this.teardown();
    this.store.set({ ...EMPTY_FORM, profile: this.lastProfile });
  }

  /** Stops listening and disconnects (leaving the page). */
  dispose(): void {
    this.teardown();
    this.store.set(EMPTY_FORM);
  }

  // --- internals -----------------------------------------------------------

  private openSocket(): NexPlaySocket {
    const socket = this.deps.createSocket("pad");
    this.socket = socket;
    registerPadHandlers(socket, this.handlerContext);
    this.latencyMonitor.attach(socket);
    return socket;
  }

  private readonly handlerContext: PadHandlerContext = {
    store: this.store,
    rejoin: () => void this.rejoin(),
    end: (reason, options) => this.end(reason, options),
  };

  /** §11: reclaims the stored seat on every connection. */
  private async rejoin() {
    const socket = this.socket;
    const saved = this.deps.storage.load(this.code);
    if (!socket || !saved) return;

    const joined = await request(socket, "room:join", {
      code: this.code,
      ...saved,
    });
    if (socket !== this.socket) return;
    if (joined.ok) {
      this.seat(joined.data, saved);
      return;
    }
    switch (joined.error.code) {
      case "TIMEOUT":
        this.store.update((current) =>
          current.kind === "joined"
            ? { ...current, notice: joined.error }
            : current,
        );
        return;
      case "ROOM_NOT_FOUND":
        this.end("lost", { forget: true, error: joined.error });
        return;
      default:
        // UNKNOWN_TOKEN (seat expired)…: offer to join again.
        this.deps.storage.clear(this.code);
        this.failToForm(saved, joined.error);
    }
  }

  private seat(data: RoomJoinAckData, profile: PlayerProfile) {
    this.deps.storage.save(this.code, { ...profile, token: data.token });
    this.store.set({
      kind: "joined",
      playerId: data.playerId,
      room: data.state,
      layout: data.layout,
      layoutRev: data.layoutRev,
      link: "online",
      notice: null,
    });
  }

  private end(
    reason: PadEndReason,
    options: { forget: boolean; error?: ClientError | null },
  ) {
    if (options.forget) this.deps.storage.clear(this.code);
    this.teardown();
    this.store.set({ kind: "ended", reason, error: options.error ?? null });
  }

  private failToForm<T>(profile: PlayerProfile, error: ClientError): Result<T> {
    this.teardown();
    this.store.set({ kind: "form", submitting: false, error, profile });
    return fail(error);
  }

  private teardown() {
    const socket = this.socket;
    this.socket = null;
    this.latencyMonitor.stop();
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }
  }
}
