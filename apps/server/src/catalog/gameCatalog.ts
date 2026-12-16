import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  type CatalogGame,
  type CatalogResponse,
  type GameManifest,
  GameManifestSchema,
} from "@nexplay/protocol";

/**
 * The games folder: `GAMES_DIR`, or the repository's `games/`. Relative paths
 * start from the working directory, which is `apps/server` for the package
 * scripts (like their `../../.env`).
 */
export function resolveGamesDir(env = process.env.GAMES_DIR): string {
  return path.resolve(env || "../../games");
}

/** URL prefix the game files are served under: `/games/<id>/<file>`. */
export const GAMES_URL_PREFIX = "/games/";

/** One or more games in the games folder are invalid. */
export class CatalogError extends Error {
  constructor(readonly problems: string[]) {
    super(`Invalid game catalog:\n- ${problems.join("\n- ")}`);
  }
}

/** The games the server knows, by id. Read-only once loaded. */
export class GameCatalog {
  private readonly games: ReadonlyMap<string, GameManifest>;

  constructor(manifests: readonly GameManifest[]) {
    this.games = new Map(manifests.map((game) => [game.id, game]));
  }

  get(id: string): GameManifest | undefined {
    return this.games.get(id);
  }

  /** Every game, sorted by name. */
  list(): GameManifest[] {
    return [...this.games.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }

  /** The public `GET /catalog` body; `baseUrl` is the server's origin. */
  toCatalogResponse(baseUrl: string): CatalogResponse {
    return { games: this.list().map((game) => toCatalogGame(game, baseUrl)) };
  }
}

/** URL of a file inside a game folder, each segment encoded. */
export function gameFileUrl(baseUrl: string, id: string, file: string) {
  const encoded = file.split("/").map(encodeURIComponent).join("/");
  return new URL(`${GAMES_URL_PREFIX}${id}/${encoded}`, baseUrl).href;
}

function toCatalogGame(game: GameManifest, baseUrl: string): CatalogGame {
  return {
    id: game.id,
    name: game.name,
    description: game.description,
    type: game.type,
    players: game.players,
    durationMinutes: game.durationMinutes,
    accessibility: game.accessibility,
    icon: {
      url: gameFileUrl(baseUrl, game.id, game.icon.path),
      alt: game.icon.alt,
    },
    cover: {
      url: gameFileUrl(baseUrl, game.id, game.cover.path),
      alt: game.cover.alt,
    },
  };
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/** Reads and checks `<gamesDir>/<folder>/manifest.json`. */
async function loadGame(
  gamesDir: string,
  folder: string,
): Promise<{ game: GameManifest } | { problems: string[] }> {
  const dir = path.join(gamesDir, folder);
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path.join(dir, "manifest.json"), "utf8"));
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return { problems: [`${folder}: cannot read manifest.json (${reason})`] };
  }

  const parsed = GameManifestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      problems: parsed.error.issues.map(
        (issue) =>
          `${folder}: manifest.json ${issue.path.join(".") || "(root)"}: ${issue.message}`,
      ),
    };
  }

  const game = parsed.data;
  const problems: string[] = [];
  if (game.id !== folder) {
    problems.push(`${folder}: manifest id "${game.id}" must match its folder`);
  }
  for (const [field, file] of [
    ["entry", game.entry],
    ["icon.path", game.icon.path],
    ["cover.path", game.cover.path],
  ] as const) {
    if (!(await exists(path.join(dir, file)))) {
      problems.push(`${folder}: ${field} "${file}" does not exist`);
    }
  }
  return problems.length > 0 ? { problems } : { game };
}

/**
 * Loads every `games/<id>/manifest.json` (ADR-0009). Each manifest is checked
 * against `GameManifestSchema`, its id must match its folder, and its entry,
 * icon and cover files must exist. Any invalid game fails the whole load, so a broken game
 * is caught at startup instead of in front of players. Files at the top level
 * (README, .gitkeep) and folders starting with `.` are ignored.
 */
export async function loadGameCatalog(gamesDir: string): Promise<GameCatalog> {
  const entries = await readdir(gamesDir, { withFileTypes: true });
  const folders = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();

  const results = await Promise.all(
    folders.map((folder) => loadGame(gamesDir, folder)),
  );
  const problems = results.flatMap((r) => ("problems" in r ? r.problems : []));
  if (problems.length > 0) throw new CatalogError(problems);
  return new GameCatalog(results.flatMap((r) => ("game" in r ? [r.game] : [])));
}
