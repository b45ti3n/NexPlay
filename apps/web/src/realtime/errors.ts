import {
  type ErrorCode,
  ErrorCodeSchema,
  type ProtocolError,
  ProtocolErrorSchema,
} from "@nexplay/protocol";

/** Protocol error codes (§13) plus the failures that never reach the server. */
export type ClientErrorCode = ErrorCode | "TIMEOUT" | "CONNECTION_FAILED";

/**
 * An error as the UI sees it. `code` drives the displayed (translated)
 * message; `serverMessage` and `details` are kept for debugging.
 */
export type ClientError = {
  code: ClientErrorCode;
  serverMessage?: string;
  details?: unknown;
};

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: ClientError };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = <T = never>(error: ClientError): Result<T> => ({
  ok: false,
  error,
});

export function fromProtocolError(error: ProtocolError): ClientError {
  return {
    code: error.code,
    serverMessage: error.message,
    ...(error.details !== undefined && { details: error.details }),
  };
}

/**
 * A refused handshake carries a ProtocolError in `data` and its code in
 * `message` (§3). Anything else is a network failure.
 */
export function fromConnectError(
  error: Error & { data?: unknown },
): ClientError {
  const data = ProtocolErrorSchema.safeParse(error.data);
  if (data.success) return fromProtocolError(data.data);
  const code = ErrorCodeSchema.safeParse(error.message);
  if (code.success) return { code: code.data };
  return { code: "CONNECTION_FAILED", serverMessage: error.message };
}
