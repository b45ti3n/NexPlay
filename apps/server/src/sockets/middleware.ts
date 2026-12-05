import {
  DEFAULT_ERROR_MESSAGES,
  type ErrorCode,
  HandshakeAuthSchema,
  PROTOCOL_VERSION,
  type ProtocolError,
} from "@nexplay/protocol";
import type { ExtendedError } from "socket.io";
import type { TypedSocket } from "./types.js";

function handshakeError(code: ErrorCode): ExtendedError {
  const error: ExtendedError = new Error(code);
  error.data = {
    code,
    message: DEFAULT_ERROR_MESSAGES[code],
  } satisfies ProtocolError;
  return error;
}

export function handshakeMiddleware(
  socket: TypedSocket,
  next: (err?: ExtendedError | undefined) => void,
) {
  const result = HandshakeAuthSchema.safeParse(socket.handshake.auth);
  if (!result.success) {
    const version = socket.handshake.auth?.v;
    const code =
      version !== undefined && version !== PROTOCOL_VERSION
        ? "VERSION_MISMATCH"
        : "INVALID_MESSAGE";
    next(handshakeError(code));
    return;
  }
  socket.data.role = result.data.role;
  next();
}
