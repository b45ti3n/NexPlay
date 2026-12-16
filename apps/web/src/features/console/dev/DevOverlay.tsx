import type { RoomState } from "@nexplay/protocol";
import type { ConsoleSession } from "../../../realtime";
import { InputLog } from "./InputLog";
import { LatencyTable } from "./LatencyTable";
import { LATENCY_TARGET_MS } from "./latencyFormat";

type DevOverlayProps = { session: ConsoleSession; room: RoomState };

/**
 * Developer mode of §10 (`?dev` on the console room URL): latency of the real
 * phones over the real network, and the inputs the console receives. It
 * floats over the room so it stays visible while a game runs.
 */
export function DevOverlay({ session, room }: DevOverlayProps) {
  return (
    <aside
      aria-label="Developer overlay"
      className="fixed right-4 bottom-4 z-40 max-h-[70vh] w-[min(36rem,calc(100vw-2rem))] overflow-auto rounded-3xl bg-card p-4 shadow-card contrast-more:ring-2 contrast-more:ring-ink"
    >
      <details open>
        <summary className="cursor-pointer font-display text-lg font-bold">
          Developer overlay
        </summary>
        <div className="flex flex-col gap-4 pt-3">
          <LatencyTable room={room} />
          <p className="text-xs text-ink-subtle">
            Input latency is estimated as pad RTT / 2 + console RTT / 2, so
            device clocks are never compared. Target: under {LATENCY_TARGET_MS}{" "}
            ms on a local network. Game frame time is not included yet. Averages
            cover the last 10 measurements.
          </p>
          <details>
            <summary className="cursor-pointer font-display font-bold">
              Inputs
            </summary>
            <div className="pt-2">
              <InputLog room={room} session={session} />
            </div>
          </details>
        </div>
      </details>
    </aside>
  );
}
