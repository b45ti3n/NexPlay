import type { RoomState } from "@nexplay/protocol";
import { useOutletContext } from "react-router";
import type { ConsoleSession } from "../../realtime";

/** Link to the server as the room screens show it. */
export type RoomLinkStatus = "online" | "reconnecting" | "ended";

/**
 * What `ConsoleRoomPage` hands to the screens of an open room (lobby,
 * catalog) through the router's `<Outlet>`.
 */
export type ConsoleRoomContext = {
  room: RoomState;
  session: ConsoleSession;
  status: RoomLinkStatus;
  /** Server notice to show, already turned into text. */
  message: string | null;
  devMode: boolean;
  onCloseRoom: () => void;
};

export function useConsoleRoom(): ConsoleRoomContext {
  return useOutletContext<ConsoleRoomContext>();
}
