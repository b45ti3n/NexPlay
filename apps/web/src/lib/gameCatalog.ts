import { type GameManifest, isGameManifest, MOCK_GAMES } from "./gameManifest";

export type GameCatalog = {
  source: "manifest" | "mock";
  games: GameManifest[];
  invalidManifestCount: number;
};

const manifestModules = import.meta.glob<unknown>(
  "../../../../games/*/manifest.json",
  { eager: true, import: "default" },
);

export function loadGameCatalog(): GameCatalog {
  const manifests = Object.values(manifestModules);
  const games: GameManifest[] = [];
  let invalidManifestCount = 0;

  for (const manifest of manifests) {
    if (
      !isGameManifest(manifest) ||
      games.some((game) => game.id === manifest.id)
    ) {
      invalidManifestCount += 1;
      continue;
    }

    games.push(manifest);
  }
  games.sort((left, right) => left.name.localeCompare(right.name, "fr"));

  if (games.length === 0) {
    return {
      source: "mock",
      games: MOCK_GAMES,
      invalidManifestCount,
    };
  }

  return {
    source: "manifest",
    games,
    invalidManifestCount,
  };
}
