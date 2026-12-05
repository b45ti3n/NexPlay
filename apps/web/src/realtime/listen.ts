import { S2C_SCHEMAS, type ServerToClientEvents } from "@nexplay/protocol";
import type { NexPlaySocket } from "./socket";

export type ServerEventName = keyof ServerToClientEvents;
export type ServerPayload<E extends ServerEventName> = Parameters<
  ServerToClientEvents[E]
>[0];

/**
 * Listens to a server event and checks its payload against the protocol
 * schema first. A payload that does not match is a server bug: it is logged
 * and dropped instead of reaching the UI.
 */
export function listen<E extends ServerEventName>(
  socket: NexPlaySocket,
  event: E,
  handler: (payload: ServerPayload<E>) => void,
): void {
  const listener = (payload: unknown) => {
    const parsed = S2C_SCHEMAS[event].safeParse(payload);
    if (!parsed.success) {
      console.error(`Dropped invalid "${event}" payload`, parsed.error.issues);
      return;
    }
    handler(parsed.data as ServerPayload<E>);
  };
  socket.on(event, listener as never);
}
