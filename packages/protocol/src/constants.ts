export const PROTOCOL_VERSION = 1 as const;
// export const GAME_CHANNEL_NS = "nexplay" as const;

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 5;
export const ROOM_CODE_REGEX = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`,
);

export const PLAYER_ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
export const PLAYER_ID_SUFFIX_LENGTH = 4;

export const LIMITS = {
  maxPlayers: 4,
  maxPayloadBytes: 65_536, // 64 KB
  maxLayoutBytes: 8_192, // 8 KB
  maxLayoutComponents: 12,
  maxChoiceOptions: 12,
  maxTextLength: 60,
  maxPrivateMsgLength: 500,
  nicknameMin: 1,
  nicknameMax: 16,
  hapticMaxEntries: 10,
  hapticMaxStepMs: 500,
  hapticMaxTotalMs: 1_500,
  maxManifestLayouts: 16,
  /** Highest RTT a client may report in `rtt:ping`. */
  maxRttMs: 60_000,
} as const;

export const TIMEOUTS = {
  playerGraceMs: 60_000,
  consoleGraceMs: 120_000,
  idleTimeoutMs: 1_800_000,
  heartbeatIntervalMs: 1_000,
  watchdogTimeoutMs: 5_000,
  rttPingIntervalMs: 2_000,
  /**
   * A ping without ack after this delay counts as a missed pong. Shorter than
   * the interval, so a lost pong never delays the next ping.
   */
  rttPingTimeoutMs: 1_500,
  /** A reported RTT older than this (3 pings) is unknown again. */
  rttStaleMs: 6_000,
} as const;

export const CLIENT_ROLES = ["console", "pad"] as const;

export const ROOM_PHASES = ["lobby", "playing", "paused", "ended"] as const;

export const LAYOUT_ORIENTATIONS = ["portrait", "landscape", "any"] as const;

/** Area of the controller a component is placed in. Stacked in this order in portrait. */
export const LAYOUT_ZONES = [
  "top",
  "left",
  "center",
  "right",
  "bottom",
] as const;

/** Fixed palette: the platform owns the colors so contrast stays at 4.5:1 or more. */
export const COMPONENT_VARIANTS = [
  "primary",
  "secondary",
  "success",
  "danger",
  "neutral",
] as const;

export const COMPONENT_SIZES = ["sm", "md", "lg"] as const;

/** Icon set shipped with the platform. Games cannot load their own images on the pad. */
export const CONTROLLER_ICONS = [
  "arrow-up",
  "arrow-down",
  "arrow-left",
  "arrow-right",
  "jump",
  "fire",
  "shield",
  "action",
  "check",
  "close",
  "pause",
  "play",
  "star",
  "heart",
  "bolt",
  "hand",
] as const;

export const GAME_TYPES = ["action", "party", "other"] as const;

export const HAPTIC_PRESETS = [
  "light",
  "medium",
  "heavy",
  "success",
  "error",
] as const;

export const BUTTON_STATES = ["down", "up"] as const;

export const DPAD_DIRECTIONS = [
  "none",
  "up",
  "down",
  "left",
  "right",
  "up-left",
  "up-right",
  "down-left",
  "down-right",
] as const;

export const AVATAR_IDS = [
  "avatar-01",
  "avatar-02",
  "avatar-03",
  "avatar-04",
  "avatar-05",
  "avatar-06",
  "avatar-07",
  "avatar-08",
  "avatar-09",
  "avatar-10",
  "avatar-11",
  "avatar-12",
] as const;
