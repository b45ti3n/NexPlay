import { LIMITS, type RoomState } from "@nexplay/protocol";
import { Pill } from "../../../shared/ui/Pill";
import type { RoomLinkStatus } from "../roomContext";

function statusLabel(status: RoomLinkStatus, room: RoomState): string {
  if (status === "reconnecting") return "Reconnecting…";
  if (status === "ended") return "Room closed";
  return `Room open · ${room.players.length} of ${LIMITS.maxPlayers}`;
}

/** The header pill of every room screen: link state and seats taken. */
export function RoomStatusPill({
  room,
  status,
}: {
  room: RoomState;
  status: RoomLinkStatus;
}) {
  return <Pill live={status === "online"}>{statusLabel(status, room)}</Pill>;
}
