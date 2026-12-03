import {
  type Ack,
  ackError,
  DEFAULT_ERROR_MESSAGES,
  type ErrorCode,
} from "@nexplay/protocol";

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message = DEFAULT_ERROR_MESSAGES[code],
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export function toAckError(err: unknown): Ack<never> {
  if (err instanceof AppError) {
    return ackError(err.code, err.message, err.details);
  }
  return ackError("INVALID_MESSAGE", "Unexpected server error.");
}
