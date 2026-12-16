import type { ClientError, ClientErrorCode } from "../../realtime";

/**
 * User-facing text for the error codes the server sends today, plus the
 * client-side ones (§13: codes are stable, messages are ours). Codes tied to
 * features the server does not handle yet fall back to a generic message.
 */
const MESSAGES: Partial<Record<ClientErrorCode, string>> = {
  INVALID_MESSAGE: "The request sent to the server was invalid.",
  VERSION_MISMATCH:
    "This version of NexPlay is out of date. Please reload the page.",
  ROOM_NOT_FOUND: "This room does not exist or has been closed.",
  ROOM_FULL: "This room is full.",
  NICKNAME_INVALID:
    "This nickname is not allowed. Use 1 to 16 letters, digits, spaces, hyphens or underscores.",
  NICKNAME_TAKEN:
    "This nickname is already taken in this room. Try another one.",
  UNKNOWN_TOKEN: "Your session in this room has expired.",
  NOT_HOST: "Only the host can do this.",
  NOT_ALLOWED: "This action is not possible right now.",
  GAME_NOT_FOUND: "This game is no longer in the catalog.",
  NOT_ENOUGH_PLAYERS: "Not enough players for this game yet.",
  TOO_MANY_PLAYERS: "Too many players for this game.",
  REPLACED: "This room was opened in another tab or on another device.",
  TIMEOUT: "The server is not responding.",
  CONNECTION_FAILED: "Unable to reach the server.",
};

export function errorMessage(error: ClientError): string {
  return MESSAGES[error.code] ?? `Something went wrong (${error.code}).`;
}
