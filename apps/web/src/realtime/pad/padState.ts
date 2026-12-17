import type {
  A11yPrefs,
  AvatarId,
  InputPayload,
  Layout,
  PlayerId,
  RoomState,
} from "@nexplay/protocol";
import type { ClientError } from "../errors";

/** What the player chooses before joining (sent with every `room:join`). */
export type PlayerProfile = {
  nickname: string;
  avatarId: AvatarId;
  a11y: A11yPrefs;
};

/**
 * - `left`: the player left (room:leave).
 * - `closed`: the room is gone (room:closed).
 * - `replaced`: the seat was taken by another tab or device (REPLACED).
 * - `lost`: the seat or the room cannot be reached any more.
 */
export type PadEndReason = "left" | "closed" | "replaced" | "lost";

export type PadState =
  | {
      kind: "form";
      submitting: boolean;
      error: ClientError | null;
      /** Last profile used, to prefill the form. */
      profile: PlayerProfile | null;
    }
  /** Reclaiming the stored seat after a reload (§11). */
  | { kind: "rejoining" }
  | {
      kind: "joined";
      playerId: PlayerId;
      room: RoomState;
      /** Controller to display, null until the console sends one (§8). */
      layout: Layout | null;
      layoutRev: number;
      link: "online" | "reconnecting";
      /** Last asynchronous `error` from the server (any code but REPLACED). */
      notice: ClientError | null;
    }
  | { kind: "ended"; reason: PadEndReason; error: ClientError | null };

export type PadFormState = Extract<PadState, { kind: "form" }>;

export const EMPTY_FORM: PadFormState = {
  kind: "form",
  submitting: false,
  error: null,
  profile: null,
};

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/** An input as the controller builds it; the session adds `lr`, `seq`, `t`. */
export type InputDraft = DistributiveOmit<InputPayload, "lr" | "seq" | "t">;
