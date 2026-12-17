import {
  type Ack,
  type ClientRole,
  type ClientToServerEvents,
  PROTOCOL_VERSION,
  type ServerToClientEvents,
} from "@nexplay/protocol";
import { io, type Socket } from "socket.io-client";
import {
  type ClientError,
  fail,
  fromConnectError,
  fromProtocolError,
  ok,
  type Result,
} from "./errors";

export type NexPlaySocket = Socket<ServerToClientEvents, ClientToServerEvents>;
export type SocketFactory = (role: ClientRole) => NexPlaySocket;

/** How long a request waits for its ack before failing with TIMEOUT. */
export const ACK_TIMEOUT_MS = 5_000;

/** Handshake of §3: WebSocket only, protocol version and role in `auth`. */
export const createSocket: SocketFactory = (role) =>
  io(import.meta.env.VITE_API_URL, {
    autoConnect: false,
    transports: ["websocket"],
    auth: { v: PROTOCOL_VERSION, role },
  });

/** Connects and resolves on the first `connect` or `connect_error`. */
export function openConnection(socket: NexPlaySocket): Promise<Result<void>> {
  if (socket.connected) return Promise.resolve(ok(undefined));
  return new Promise((resolve) => {
    const onConnect = () => {
      cleanup();
      resolve(ok(undefined));
    };
    const onError = (error: Error) => {
      cleanup();
      resolve(fail(fromConnectError(error)));
    };
    const cleanup = () => {
      socket.off("connect", onConnect);
      socket.off("connect_error", onError);
    };
    socket.on("connect", onConnect);
    socket.on("connect_error", onError);
    socket.connect();
  });
}

/** Client → server events answered with an ack (§5). */
export type RequestEventName = {
  [E in keyof ClientToServerEvents]: Parameters<
    ClientToServerEvents[E]
  > extends [unknown, unknown]
    ? E
    : never;
}[keyof ClientToServerEvents];

export type RequestPayload<E extends RequestEventName> = Parameters<
  ClientToServerEvents[E]
>[0];

export type RequestData<E extends RequestEventName> = Parameters<
  ClientToServerEvents[E]
>[1] extends (response: Ack<infer T>) => void
  ? T
  : never;

/**
 * Sends a request and waits for its ack (§1). The ack's error becomes a
 * ClientError; no ack within `timeoutMs` (default ACK_TIMEOUT_MS) becomes
 * TIMEOUT.
 */
export async function request<E extends RequestEventName>(
  socket: NexPlaySocket,
  event: E,
  payload: RequestPayload<E>,
  { timeoutMs = ACK_TIMEOUT_MS }: { timeoutMs?: number } = {},
): Promise<Result<RequestData<E>>> {
  // timeout() returns the same socket with a timeout flag; its typings
  // rewrite the ack signature, so the plain typed socket is used to emit.
  const timed = socket.timeout(timeoutMs) as unknown as NexPlaySocket;
  let ack: Ack<RequestData<E>>;
  try {
    ack = await (
      timed.emitWithAck as (
        event: E,
        payload: RequestPayload<E>,
      ) => Promise<Ack<RequestData<E>>>
    )(event, payload);
  } catch {
    const timeout: ClientError = { code: "TIMEOUT" };
    return fail(timeout);
  }
  return ack.ok ? ok(ack.data) : fail(fromProtocolError(ack.error));
}
