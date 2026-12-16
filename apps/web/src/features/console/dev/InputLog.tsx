import type { InputEvent, RoomState } from "@nexplay/protocol";
import { useEffect, useState } from "react";
import type { ConsoleSession } from "../../../realtime";

/** Inputs kept on screen. */
const LOG_SIZE = 10;

function describeValue(event: InputEvent): string {
  switch (event.type) {
    case "button":
      return event.state;
    case "dpad":
      return event.dir;
    case "joystick":
      return `${event.x.toFixed(2)}, ${event.y.toFixed(2)}`;
    case "text":
      return `"${event.value}"`;
    case "choice":
      return event.selected.join(", ");
  }
}

type LoggedInput = { id: number; event: InputEvent };

const cell = "px-2 py-1 text-left";

/** The last `input:event` received by the console, newest first. */
export function InputLog({
  session,
  room,
}: {
  session: ConsoleSession;
  room: RoomState;
}) {
  const [log, setLog] = useState<LoggedInput[]>([]);

  useEffect(() => {
    let nextId = 0;
    return session.onInput((event) => {
      const entry = { id: nextId++, event };
      setLog((current) => [entry, ...current].slice(0, LOG_SIZE));
    });
  }, [session]);

  if (log.length === 0) {
    return <p className="text-sm text-ink-subtle">No input received yet.</p>;
  }

  const nickname = (playerId: string) =>
    room.players.find((p) => p.id === playerId)?.nickname ?? playerId;

  return (
    <table className="w-full text-sm tabular-nums">
      <caption className="sr-only">Last inputs received</caption>
      <thead className="text-ink-subtle">
        <tr>
          <th className={cell} scope="col">
            Player
          </th>
          <th className={cell} scope="col">
            Component
          </th>
          <th className={cell} scope="col">
            Value
          </th>
          <th className={cell} scope="col">
            Seq
          </th>
          <th className={cell} scope="col">
            Server time (st)
          </th>
        </tr>
      </thead>
      <tbody className="font-bold">
        {log.map(({ id, event }) => (
          <tr className="border-t border-line-soft" key={id}>
            <td className={cell}>{nickname(event.playerId)}</td>
            <td className={cell}>{event.c}</td>
            <td className={cell}>{describeValue(event)}</td>
            <td className={cell}>{event.seq}</td>
            <td className={cell}>{event.st}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
