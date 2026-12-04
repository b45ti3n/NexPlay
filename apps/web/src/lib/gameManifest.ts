export type GameType = "action" | "party" | "other";

export type GameAccessibility = {
  largeText: boolean;
  reduceFlashing: boolean;
  noVibration: boolean;
};

export type GameManifest = {
  id: string;
  name: string;
  version: string;
  description: string;
  type: GameType;
  players: {
    min: number;
    max: number;
  };
  durationMinutes: number;
  controller: {
    components: string[];
    privateMessages: boolean;
    haptics: boolean;
  };
  accessibility: GameAccessibility;
  entry: string;
  icon: {
    path: string;
    alt: string;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAccessibility(value: unknown): value is GameAccessibility {
  return (
    isRecord(value) &&
    typeof value.largeText === "boolean" &&
    typeof value.reduceFlashing === "boolean" &&
    typeof value.noVibration === "boolean"
  );
}

export function isGameManifest(value: unknown): value is GameManifest {
  if (!isRecord(value) || !isRecord(value.players)) return false;
  if (!isRecord(value.controller) || !isRecord(value.icon)) return false;

  const { min, max } = value.players;
  const validType =
    value.type === "action" || value.type === "party" || value.type === "other";

  return (
    typeof value.id === "string" &&
    /^[a-z0-9][a-z0-9-]*$/.test(value.id) &&
    typeof value.name === "string" &&
    typeof value.version === "string" &&
    typeof value.description === "string" &&
    validType &&
    typeof min === "number" &&
    Number.isInteger(min) &&
    min >= 1 &&
    typeof max === "number" &&
    Number.isInteger(max) &&
    max >= min &&
    max <= 4 &&
    typeof value.durationMinutes === "number" &&
    Number.isFinite(value.durationMinutes) &&
    value.durationMinutes > 0 &&
    Array.isArray(value.controller.components) &&
    value.controller.components.every(
      (component) => typeof component === "string",
    ) &&
    typeof value.controller.privateMessages === "boolean" &&
    typeof value.controller.haptics === "boolean" &&
    isAccessibility(value.accessibility) &&
    typeof value.entry === "string" &&
    typeof value.icon.path === "string" &&
    typeof value.icon.alt === "string"
  );
}
