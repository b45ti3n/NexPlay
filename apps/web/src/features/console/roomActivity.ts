import type { RoomState } from "@nexplay/protocol";
import { useEffect, useRef, useState } from "react";

export function describeRoomStateChange(
  previous: RoomState,
  current: RoomState,
): string | null {
  const previousPlayers = new Map(
    previous.players.map((player) => [player.id, player]),
  );
  const currentPlayers = new Map(
    current.players.map((player) => [player.id, player]),
  );
  const changes: string[] = [];

  for (const player of current.players) {
    const previousPlayer = previousPlayers.get(player.id);
    if (!previousPlayer) {
      changes.push(`${player.nickname} joined the room.`);
    } else if (!previousPlayer.connected && player.connected) {
      changes.push(`${player.nickname} reconnected.`);
    } else if (previousPlayer.connected && !player.connected) {
      changes.push(`${player.nickname} disconnected.`);
    }
  }

  for (const player of previous.players) {
    if (!currentPlayers.has(player.id)) {
      changes.push(`${player.nickname} left the room.`);
    }
  }

  return changes.length > 0 ? changes.join(" ") : null;
}

/** Latest "who joined / left / reconnected" sentence, from snapshot diffs. */
export function useRoomActivity(room: RoomState): string | null {
  const previous = useRef(room);
  const [activity, setActivity] = useState<string | null>(null);
  useEffect(() => {
    if (previous.current === room) return;
    const change = describeRoomStateChange(previous.current, room);
    previous.current = room;
    if (change) setActivity(change);
  }, [room]);
  return activity;
}
