import type {
  ClientRole,
  ClientToServerEvents,
  ServerToClientEvents,
} from "@nexplay/protocol";
import { PROTOCOL_VERSION } from "@nexplay/protocol";
import { io, type Socket } from "socket.io-client";

export type NexPlaySocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const apiUrl = import.meta.env.VITE_API_URL;

export function createNexPlaySocket(role: ClientRole): NexPlaySocket {
  return io(apiUrl, {
    autoConnect: false,
    transports: ["websocket"],
    auth: { v: PROTOCOL_VERSION, role },
  }) as NexPlaySocket;
}

export function connectSocket(socket: NexPlaySocket): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      socket.off("connect", onConnect);
      socket.off("connect_error", onError);
    };
    const onConnect = () => {
      cleanup();
      resolve();
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    socket.once("connect", onConnect);
    socket.once("connect_error", onError);
    socket.connect();
  });
}
