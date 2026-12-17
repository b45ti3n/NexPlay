type Listener = (...args: unknown[]) => void;
type Responder = (payload: unknown) => unknown;

/**
 * Stand-in for a socket.io-client socket. Tests play the server: they answer
 * requests (`respond`), push events (`serverEmit`) and drive the connection
 * (`serverConnect`, `drop`, `refuse`).
 */
export class FakeClientSocket {
  connected = false;
  active = false;
  /** Requests sent by the client, in order. */
  readonly sent: { event: string; payload: unknown }[] = [];
  /** How the next connect() ends: "connect" or a connect_error. */
  onConnect: "connect" | Error | "pending" = "connect";
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly responders = new Map<string, Responder>();
  private nextTimeoutMs: number | null = null;

  // --- socket.io-client API used by the sessions ---
  on(event: string, listener: Listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)?.add(listener);
    return this;
  }
  off(event: string, listener: Listener) {
    this.listeners.get(event)?.delete(listener);
    return this;
  }
  removeAllListeners() {
    this.listeners.clear();
    return this;
  }
  connect() {
    this.active = true;
    const outcome = this.onConnect;
    queueMicrotask(() => {
      if (outcome === "connect") this.serverConnect();
      else if (outcome instanceof Error) this.refuse(outcome);
    });
    return this;
  }
  disconnect() {
    const wasConnected = this.connected;
    this.connected = false;
    this.active = false;
    if (wasConnected) this.fire("disconnect", "io client disconnect");
    return this;
  }
  timeout(ms: number) {
    this.nextTimeoutMs = ms;
    return this;
  }
  emitWithAck(event: string, payload: unknown): Promise<unknown> {
    this.sent.push({ event, payload });
    const timeoutMs = this.nextTimeoutMs;
    this.nextTimeoutMs = null;
    const responder = this.responders.get(event);
    if (!responder) {
      return Promise.reject(new Error("operation has timed out"));
    }
    const answer = Promise.resolve(responder(payload));
    if (timeoutMs === null) return answer;
    // Like Socket.IO: an ack later than the timeout is dropped.
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("operation has timed out")),
        timeoutMs,
      );
      void answer.then((value) => {
        clearTimeout(timer);
        resolve(value);
      });
    });
  }
  /** Fire-and-forget events (no ack). */
  emit(event: string, payload: unknown) {
    this.sent.push({ event, payload });
    return this;
  }

  // --- server side, for tests ---
  respond(event: string, responder: Responder) {
    this.responders.set(event, responder);
  }
  serverConnect() {
    this.connected = true;
    this.active = true;
    this.fire("connect");
  }
  serverEmit(event: string, payload: unknown) {
    this.fire(event, payload);
  }
  /** Network loss: Socket.IO keeps trying to reconnect. */
  drop() {
    this.connected = false;
    this.fire("disconnect", "transport close");
  }
  /** The server refuses the handshake: Socket.IO stops trying. */
  refuse(error: Error) {
    this.connected = false;
    this.active = false;
    this.fire("connect_error", error);
  }
  requests(event: string): unknown[] {
    return this.sent.filter((s) => s.event === event).map((s) => s.payload);
  }

  private fire(event: string, ...args: unknown[]) {
    for (const listener of [...(this.listeners.get(event) ?? [])]) {
      listener(...args);
    }
  }
}

export async function flush() {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

/** `onConnect`: how the connect() of the sockets it creates ends. */
export function socketFactory(
  onConnect: FakeClientSocket["onConnect"] = "connect",
) {
  const sockets: FakeClientSocket[] = [];
  const createSocket = () => {
    const socket = new FakeClientSocket();
    socket.onConnect = onConnect;
    sockets.push(socket);
    return socket as never;
  };
  return {
    sockets,
    createSocket,
    last: () => sockets.at(-1) as FakeClientSocket,
  };
}

export const ack = <T>(data: T) => ({ ok: true, data });
export const nack = (code: string) => ({
  ok: false,
  error: { code, message: code },
});
