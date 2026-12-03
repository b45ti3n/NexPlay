import type { ErrorCode } from "@nexplay/protocol";

export class AppError extends Error {
  constructor(message: ErrorCode) {
    super(message);
    this.name = "AppError";
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
