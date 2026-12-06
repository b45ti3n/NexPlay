import type { RoomCode } from "@nexplay/protocol";

/** Every URL of the app (ADR-0004). Build links from here, never by hand. */
export const paths = {
  console: "/console",
  consoleRoom: (code: RoomCode) => `/console/room/${code}`,
  /** Where the lobby QR code points. */
  pad: (code: RoomCode) => `/pad/${code}`,
  accessibility: "/accessibility",
} as const;
