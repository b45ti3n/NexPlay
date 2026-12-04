import { HandshakeAuthSchema, PROTOCOL_VERSION } from "@nexplay/protocol";
import type { ExtendedError } from "socket.io";
import type { TypedSocket } from "./types.js";

export function handshakeMidleware(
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
    next(new Error(code));
    return;
  }

  socket.data.role = result.data.role;
  next();
}
