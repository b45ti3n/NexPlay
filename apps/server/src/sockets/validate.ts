import {
  type Ack,
  ackError,
  C2S_SCHEMAS,
  type ClientToServerEventName,
  type ClientToServerEvents,
  DEFAULT_ERROR_MESSAGES,
} from "@nexplay/protocol";
import { AppError, toAckError } from "../errors";
import type { TypedSocket } from "./types";

export type RequestEventName = {
  [E in ClientToServerEventName]: Parameters<ClientToServerEvents[E]> extends [
    unknown,
    unknown,
  ]
    ? E
    : never;
}[ClientToServerEventName];

export type RequestPayload<E extends RequestEventName> = Parameters<
  ClientToServerEvents[E]
>[0];
export type RequestAck<E extends RequestEventName> = Parameters<
  ClientToServerEvents[E]
>[1];
type AckResponse<E extends RequestEventName> = Parameters<RequestAck<E>>[0];

export type RequestHandler<E extends RequestEventName> = (
  payload: RequestPayload<E>,
  ack: RequestAck<E>,
) => void;

/** Client → server events without an ack (§5). */
export type FireAndForgetEventName = {
  [E in ClientToServerEventName]: Parameters<ClientToServerEvents[E]> extends [
    unknown,
  ]
    ? E
    : never;
}[ClientToServerEventName];

export type EventPayload<E extends FireAndForgetEventName> = Parameters<
  ClientToServerEvents[E]
>[0];

type SchemaIssue = { path: readonly PropertyKey[]; message: string };
type SchemaError = { issues: readonly SchemaIssue[] };
type IssueSummary = { path: string; message: string };

function summarizeIssues(error: SchemaError): IssueSummary[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join("."),
    message: issue.message,
  }));
}

/** Maps a schema failure to the protocol error code (§13). */
function payloadError(error: SchemaError): Ack<never> {
  const details = summarizeIssues(error);
  // Only the nickname is wrong: the dedicated code drives the form error.
  if (error.issues.every((issue) => issue.path[0] === "nickname")) {
    return ackError(
      "NICKNAME_INVALID",
      "This nickname is not allowed. Use 1 to 16 letters, digits, spaces, - or _.",
      details,
    );
  }
  return ackError("INVALID_MESSAGE", undefined, details);
}

/**
 * Registers a request handler (event with an ack). Every incoming payload is
 * validated with its Zod schema before the handler runs (§1, ADR-0005):
 * - no ack callback: the request cannot be answered and is dropped;
 * - invalid payload: answered with INVALID_MESSAGE (or NICKNAME_INVALID);
 * - the handler receives the parsed data (trimmed, normalized room code);
 * - errors thrown by the handler are answered with their AppError code.
 *
 * Handlers must stay synchronous so their ack is sent before the `room:state`
 * broadcast scheduled by the RoomManager.
 */
export function onRequest<E extends RequestEventName>(
  socket: TypedSocket,
  event: E,
  handler: RequestHandler<E>,
) {
  const listener = (...args: unknown[]) => {
    const last = args.at(-1);
    if (typeof last !== "function") return;
    const ack = last as (response: Ack<unknown>) => void;

    const payload = args.length > 1 ? args[0] : undefined;
    const parsed = C2S_SCHEMAS[event].safeParse(payload);
    if (!parsed.success) {
      ack(payloadError(parsed.error));
      return;
    }
    try {
      handler(parsed.data as RequestPayload<E>, ack as RequestAck<E>);
    } catch (err) {
      if (!(err instanceof AppError)) {
        console.error(`Unexpected error while handling ${event}`, err);
      }
      ack(toAckError(err) as AckResponse<E>);
    }
  };
  // The listener takes raw arguments on purpose: they are validated above.
  socket.on(event, listener as never);
}

/**
 * Registers a handler for an event without an ack. The payload is validated
 * first (§1): an invalid one is dropped and answered with an asynchronous
 * `error` (INVALID_MESSAGE), since there is no ack to carry it. An AppError
 * thrown by the handler is reported the same way.
 */
export function onEvent<E extends FireAndForgetEventName>(
  socket: TypedSocket,
  event: E,
  handler: (payload: EventPayload<E>) => void,
) {
  const listener = (payload: unknown) => {
    const parsed = C2S_SCHEMAS[event].safeParse(payload);
    if (!parsed.success) {
      socket.emit("error", {
        code: "INVALID_MESSAGE",
        message: DEFAULT_ERROR_MESSAGES.INVALID_MESSAGE,
        details: summarizeIssues(parsed.error),
      });
      return;
    }
    try {
      handler(parsed.data as EventPayload<E>);
    } catch (err) {
      if (!(err instanceof AppError)) {
        console.error(`Unexpected error while handling ${event}`, err);
      }
      const response = toAckError(err);
      if (!response.ok) socket.emit("error", response.error);
    }
  };
  // The listener takes a raw argument on purpose: it is validated above.
  socket.on(event, listener as never);
}
