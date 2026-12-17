import type { ClientError } from "../errors";
import { listen } from "../listen";
import { isNewerRoomState } from "../roomState";
import type { NexPlaySocket } from "../socket";
import type { Store } from "../store";
import type { PadEndReason, PadState } from "./padState";

/** What the handlers need from the session. */
export type PadHandlerContext = {
  store: Store<PadState>;
  /** Sends `room:join` with the stored token, if there is one. */
  rejoin(): void;
  /** Disconnects for good and records why. `forget` drops the stored seat. */
  end(
    reason: PadEndReason,
    options: { forget: boolean; error?: ClientError },
  ): void;
};

/** One handler per server event the pad receives (§5). */
export function registerPadHandlers(
  socket: NexPlaySocket,
  ctx: PadHandlerContext,
) {
  const isJoined = () => ctx.store.get().kind === "joined";

  listen(socket, "room:state", (state) => {
    ctx.store.update((current) =>
      current.kind === "joined" && isNewerRoomState(current.room, state)
        ? { ...current, room: state }
        : current,
    );
  });

  // §8: a newer layout replaces the displayed one.
  listen(socket, "pad:layout", ({ layout, layoutRev }) => {
    ctx.store.update((current) =>
      current.kind === "joined" && layoutRev >= current.layoutRev
        ? { ...current, layout, layoutRev }
        : current,
    );
  });

  listen(socket, "room:closed", () => {
    ctx.end("closed", { forget: true });
  });

  listen(socket, "error", (error) => {
    if (error.code === "REPLACED") {
      // Keep the stored seat: the tab that replaced us shares localStorage.
      ctx.end("replaced", { forget: false, error: { code: error.code } });
      return;
    }
    ctx.store.update((current) =>
      current.kind === "joined"
        ? {
            ...current,
            notice: { code: error.code, serverMessage: error.message },
          }
        : current,
    );
  });

  // §11: on every (re)connection the phone sends room:join with its token.
  socket.on("connect", () => {
    ctx.store.update((current) =>
      current.kind === "joined" ? { ...current, link: "online" } : current,
    );
    ctx.rejoin();
  });

  socket.on("disconnect", (reason) => {
    if (!isJoined() || reason === "io client disconnect") return;
    if (reason === "io server disconnect") {
      // The server dropped us without room:closed or REPLACED.
      ctx.end("lost", { forget: false, error: { code: "CONNECTION_FAILED" } });
      return;
    }
    ctx.store.update((current) =>
      current.kind === "joined"
        ? { ...current, link: "reconnecting" }
        : current,
    );
  });

  socket.on("connect_error", (error) => {
    // While retrying, Socket.IO keeps `active`; a refused handshake stops it.
    if (!isJoined() || socket.active) return;
    ctx.end("lost", {
      forget: false,
      error: { code: "CONNECTION_FAILED", serverMessage: error.message },
    });
  });
}
