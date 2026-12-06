import { type RoomCode, RoomJoinPayloadSchema } from "@nexplay/protocol";
import type { KeyValueStorage } from "../storage";
import type { PlayerProfile } from "./padState";

/** A `room:join` payload without the code, token required. */
const SavedSeatSchema = RoomJoinPayloadSchema.omit({ code: true }).required({
  token: true,
});

export type SavedSeat = PlayerProfile & { token: string };

/**
 * The seat token, per room code, in localStorage as §11 requires, with the
 * profile `room:join` needs to send along with it.
 */
export function padStorage(storage: KeyValueStorage) {
  const key = (code: RoomCode) => `nexplay:pad:${code}`;
  return {
    load(code: RoomCode): SavedSeat | null {
      const raw = storage.getItem(key(code));
      if (!raw) return null;
      try {
        const parsed = SavedSeatSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
    save(code: RoomCode, seat: SavedSeat) {
      storage.setItem(key(code), JSON.stringify(seat));
    },
    clear(code: RoomCode) {
      storage.removeItem(key(code));
    },
  };
}

export type PadStorage = ReturnType<typeof padStorage>;
