import type {
  ClientRole,
  ClientToServerEvents,
  PlayerId,
  RoomCode,
  ServerToClientEvents,
} from "@nexplay/protocol";
import type { DefaultEventsMap, Server, Socket } from "socket.io";

export interface SocketData {
  role?: ClientRole;
  playerId?: PlayerId;
  roomCode?: RoomCode;
}

export type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  DefaultEventsMap,
  SocketData
>;

export type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  DefaultEventsMap,
  SocketData
>;
