import type { InputEvent, RoomCode, RttReportPayload } from "@nexplay/protocol";
import { fromConnectError } from "../errors";
import { listen } from "../listen";
import { isNewerRoomState } from "../roomState";
import type { NexPlaySocket } from "../socket";
import type { Store } from "../store";
import type { ConsoleEndReason, ConsoleState } from "./consoleState";

/** What the handlers need from the session. */
export type ConsoleHandlerContext = {
  store: Store<ConsoleState>;
  /** Room of this session, null until created or resumed. */
  roomCode(): RoomCode | null;
  /** Sends `room:resume` if the session holds a console token. */
  resume(): void;
  /** Per-player RTT from the server (§10). */
  latencyReport(report: RttReportPayload): void;
  /** A validated player action (§9). */
  input(event: InputEvent): void;
  /** Disconnects for good and records why. `forget` drops the stored token. */
  end(
    reason: ConsoleEndReason,
    options: { forget: boolean; error?: ConsoleError },
  ): void;
};
type ConsoleError = Extract<ConsoleState, { kind: "ended" }>["error"];

/** One handler per server event the console receives (§5). */
export function registerConsoleHandlers(
  socket: NexPlaySocket,
  ctx: ConsoleHandlerContext,
) {
  const isActive = () => ctx.store.get().kind === "active";

  listen(socket, "room:state", (state) => {
    ctx.store.update((current) =>
      current.kind === "active" && isNewerRoomState(current.room, state)
        ? { ...current, room: state }
        : current,
    );
  });

  listen(socket, "rtt:report", (report) => ctx.latencyReport(report));

  listen(socket, "input:event", (event) => ctx.input(event));

  listen(socket, "room:closed", () => {
    ctx.end("closed", { forget: true });
  });

  listen(socket, "error", (error) => {
    if (error.code === "REPLACED") {
      ctx.end("replaced", { forget: true, error: { code: error.code } });
      return;
    }
    ctx.store.update((current) =>
      current.kind === "active"
        ? {
            ...current,
            notice: { code: error.code, serverMessage: error.message },
          }
        : current,
    );
  });

  // §11: on every (re)connection the console reclaims its room.
  socket.on("connect", () => {
    ctx.store.update((current) =>
      current.kind === "active" ? { ...current, link: "online" } : current,
    );
    ctx.resume();
  });

  socket.on("disconnect", (reason) => {
    if (!isActive() || reason === "io client disconnect") return;
    if (reason === "io server disconnect") {
      // The server dropped us without room:closed or REPLACED: no retry.
      ctx.end("lost", { forget: false, error: { code: "CONNECTION_FAILED" } });
      return;
    }
    ctx.store.update((current) =>
      current.kind === "active"
        ? { ...current, link: "reconnecting" }
        : current,
    );
  });

  socket.on("connect_error", (error) => {
    // While retrying, Socket.IO keeps `active`; a refused handshake stops it.
    if (!isActive() || socket.active) return;
    ctx.end("lost", { forget: false, error: fromConnectError(error) });
  });
}
