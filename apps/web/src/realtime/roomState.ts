import type { RoomState } from "@nexplay/protocol";

/**
 * Whether a `room:state` snapshot replaces the current one: same room and not
 * older (§6: "clients ignore older snapshots").
 */
export function isNewerRoomState(
  current: RoomState | null,
  next: RoomState,
): boolean {
  if (!current) return true;
  return next.code === current.code && next.rev >= current.rev;
}
