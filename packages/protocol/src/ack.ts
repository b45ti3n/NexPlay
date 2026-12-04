import type { ErrorCode, ProtocolError } from "./errors.js";

export const DEFAULT_ERROR_MESSAGES: Record<ErrorCode, string> = {
  INVALID_MESSAGE: "Invalid message format.",
  VERSION_MISMATCH: "Protocol version mismatch.",
  ROOM_NOT_FOUND: "Room not found.",
  ROOM_FULL: "Room is full.",
  NICKNAME_INVALID: "Nickname is invalid.",
  NICKNAME_TAKEN: "Nickname is already taken.",
  UNKNOWN_TOKEN: "Unknown or expired token.",
  NOT_HOST: "Only the room host can perform this action.",
  NOT_ALLOWED: "Action is not allowed.",
  GAME_NOT_FOUND: "Game not found.",
  NOT_ENOUGH_PLAYERS: "Not enough players to start.",
  TOO_MANY_PLAYERS: "Maximum player limit reached.",
  RATE_LIMITED: "Rate limit exceeded.",
  REPLACED: "Session replaced by another connection.",
};

export type AckOk<T> = { ok: true; data: T };
export type AckErr = { ok: false; error: ProtocolError };

export type Ack<T = void> = AckOk<T> | AckErr;

export function ackOk<T>(data: NoInfer<T>): { ok: true; data: T } {
  return { ok: true, data };
}

export function ackError(
  code: ErrorCode,
  message = DEFAULT_ERROR_MESSAGES[code],
  details?: unknown,
): Ack<never> {
  return {
    ok: false,
    error: {
      code,
      message,
      ...(details !== undefined && { details }),
    },
  };
}
