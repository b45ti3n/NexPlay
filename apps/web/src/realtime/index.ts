/**
 * Public entry point of the realtime layer. Pages and components import from
 * here; only this folder talks to Socket.IO.
 *
 * Sessions live outside React, so StrictMode's double effects and re-renders
 * never create or drop connections by accident.
 */
import type { RoomCode } from "@nexplay/protocol";
import { useEffect, useMemo } from "react";
import { ConsoleSession } from "./console/consoleSession";
import { consoleStorage } from "./console/consoleStorage";
import { PadSession } from "./pad/padSession";
import { padStorage } from "./pad/padStorage";
import { createSocket } from "./socket";
import { useStore } from "./store";

export type { ConsoleSession } from "./console/consoleSession";
export type { ConsoleState } from "./console/consoleState";
export type { ClientError, ClientErrorCode } from "./errors";
export {
  estimateInputLatency,
  type LatencyStatus,
  type LinkLatency,
  type PlayerLatency,
  type PlayersLatency,
} from "./latency";
export type { InputDraft, PadState, PlayerProfile } from "./pad/padState";
export { createStore, type Store, useStore } from "./store";

/** The screen's single console session (token kept per tab). */
const consoleSession = new ConsoleSession({
  createSocket,
  storage: consoleStorage(window.sessionStorage),
});

export function useConsoleSession() {
  return { session: consoleSession, state: useStore(consoleSession.store) };
}

/** The console's own RTT and each player's, for the developer overlay. */
export function useConsoleLatency() {
  return {
    self: useStore(consoleSession.latency),
    players: useStore(consoleSession.playersLatency),
  };
}

let padSession: PadSession | null = null;

function getPadSession(code: RoomCode): PadSession {
  if (padSession?.code !== code) {
    padSession?.dispose();
    padSession = new PadSession(code, {
      createSocket,
      storage: padStorage(window.localStorage),
    });
  }
  return padSession;
}

/** The phone's session for `code`: started on mount, disposed on unmount. */
export function usePadSession(code: RoomCode) {
  const session = useMemo(() => getPadSession(code), [code]);
  useEffect(() => {
    void session.start();
    return () => session.dispose();
  }, [session]);
  return { session, state: useStore(session.store) };
}
