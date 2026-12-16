import type { RoomState } from "@nexplay/protocol";
import { estimateInputLatency, useConsoleLatency } from "../../../realtime";
import { cx } from "../../../shared/ui/cx";
import {
  formatMs,
  LATENCY_TARGET_MS,
  linkStatus,
  playerStatus,
} from "./latencyFormat";

/** A value and its rolling average; over the §10 target, in danger ink. */
function Measure({
  value,
  average,
  target = false,
}: {
  value: number | null;
  average: number | null;
  target?: boolean;
}) {
  const over = target && value !== null && value > LATENCY_TARGET_MS;
  return (
    <span className={cx(over && "text-danger-ink")}>
      {formatMs(value)}
      {over && <span className="sr-only"> (over target)</span>}
      <span className="font-semibold text-ink-subtle">
        {" "}
        · avg {formatMs(average)}
      </span>
    </span>
  );
}

const cell = "px-2 py-1 text-left";

/**
 * §10: RTT of the console and of each player with rolling averages, and the
 * estimated input latency (pad RTT/2 + console RTT/2).
 */
export function LatencyTable({ room }: { room: RoomState }) {
  const { self, players } = useConsoleLatency();
  const seated = [...room.players].sort((a, b) => a.slot - b.slot);

  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="sr-only">Latency</caption>
      <thead className="text-ink-subtle">
        <tr>
          <th className={cell} scope="col">
            Client
          </th>
          <th className={cell} scope="col">
            RTT
          </th>
          <th className={cell} scope="col">
            Input latency
          </th>
          <th className={cell} scope="col">
            Status
          </th>
        </tr>
      </thead>
      <tbody className="font-bold">
        <tr className="border-t border-line-soft">
          <th className={cell} scope="row">
            Console
          </th>
          <td className={cell}>
            <Measure average={self.average} value={self.rtt} />
          </td>
          <td className={cell}>—</td>
          <td className={cell}>{linkStatus(self)}</td>
        </tr>
        {seated.map((player) => {
          const latency = players[player.id];
          const rtt = latency?.rtt ?? null;
          const average = latency?.average ?? null;
          return (
            <tr className="border-t border-line-soft" key={player.id}>
              <th className={cell} scope="row">
                {player.nickname}
              </th>
              <td className={cell}>
                <Measure average={average} value={rtt} />
              </td>
              <td className={cell}>
                <Measure
                  average={estimateInputLatency(average, self.average)}
                  target
                  value={estimateInputLatency(rtt, self.rtt)}
                />
              </td>
              <td className={cell}>
                {playerStatus(player.connected, latency)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
