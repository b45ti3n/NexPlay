import type { RoomCode, RoomState } from "@nexplay/protocol";
import type { ClientError } from "../errors";

/** Link to the server while a room is open. */
export type ConsoleLink = "online" | "reconnecting";

/**
 * - `closed`: the room is gone (room:closed).
 * - `replaced`: another tab or device took the room (REPLACED).
 * - `lost`: this screen can no longer reach the room (resume refused,
 *   connection refused).
 */
export type ConsoleEndReason = "closed" | "replaced" | "lost";

export type ConsoleState =
  /** No room. `error` explains why the last attempt failed, if it did. */
  | { kind: "idle"; error: ClientError | null }
  /** Creating a room, or resuming `code`. */
  | { kind: "pending"; code: RoomCode | null }
  | {
      kind: "active";
      room: RoomState;
      link: ConsoleLink;
      /** Last asynchronous `error` from the server (any code but REPLACED). */
      notice: ClientError | null;
    }
  | {
      kind: "ended";
      reason: ConsoleEndReason;
      code: RoomCode;
      /** Last known state, kept so the screen can still show the room. */
      room: RoomState | null;
      error: ClientError | null;
    };

export const IDLE_CONSOLE: ConsoleState = { kind: "idle", error: null };
