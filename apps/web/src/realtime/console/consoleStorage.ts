import { type RoomCode, SecretTokenSchema } from "@nexplay/protocol";
import type { KeyValueStorage } from "../storage";

/** The console token, per room code, so a reload can `room:resume` (§11). */
export function consoleStorage(storage: KeyValueStorage) {
  const key = (code: RoomCode) => `nexplay:console:${code}`;
  return {
    load(code: RoomCode): string | null {
      const parsed = SecretTokenSchema.safeParse(storage.getItem(key(code)));
      return parsed.success ? parsed.data : null;
    },
    save(code: RoomCode, consoleToken: string) {
      storage.setItem(key(code), consoleToken);
    },
    clear(code: RoomCode) {
      storage.removeItem(key(code));
    },
  };
}

export type ConsoleStorage = ReturnType<typeof consoleStorage>;
