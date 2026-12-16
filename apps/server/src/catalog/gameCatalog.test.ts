import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { registerCatalogRoutes } from "./catalogRoutes";
import { CatalogError, gameFileUrl, loadGameCatalog } from "./gameCatalog";

const manifest = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `Game ${id}`,
  version: "1.0.0",
  description: "A test game.",
  type: "party",
  players: { min: 2, max: 4 },
  durationMinutes: 5,
  controller: {
    layouts: {
      play: {
        title: "Play",
        orientation: "any",
        components: [{ type: "button", id: "a", label: "A" }],
      },
    },
    defaultLayout: "play",
    privateMessages: false,
    haptics: false,
  },
  accessibility: { largeText: true, reduceFlashing: true, noVibration: true },
  entry: "index.html",
  icon: { path: "icon.svg", alt: "Test icon" },
  cover: { path: "cover.svg", alt: "Test cover" },
  ...extra,
});

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "nexplay-games-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

async function addGame(
  folder: string,
  content: unknown,
  files = ["index.html", "icon.svg", "cover.svg"],
) {
  await mkdir(path.join(dir, folder));
  await writeFile(
    path.join(dir, folder, "manifest.json"),
    typeof content === "string" ? content : JSON.stringify(content),
  );
  for (const file of files) {
    await writeFile(path.join(dir, folder, file), "<svg></svg>");
  }
}

async function problemsOf(promise: Promise<unknown>): Promise<string[]> {
  try {
    await promise;
  } catch (err) {
    if (err instanceof CatalogError) return err.problems;
    throw err;
  }
  throw new Error("expected a CatalogError");
}

describe("loadGameCatalog", () => {
  it("loads every valid game, sorted by name, and ignores top-level files", async () => {
    await addGame("zeta", manifest("zeta", { name: "Zeta" }));
    await addGame("alpha", manifest("alpha", { name: "Alpha" }));
    await writeFile(path.join(dir, "README.md"), "# Games");
    await mkdir(path.join(dir, ".cache"));

    const catalog = await loadGameCatalog(dir);

    expect(catalog.list().map((g) => g.id)).toEqual(["alpha", "zeta"]);
    expect(catalog.get("zeta")?.players).toEqual({ min: 2, max: 4 });
    expect(catalog.get("nope")).toBeUndefined();
  });

  it("loads an empty folder as an empty catalog", async () => {
    expect((await loadGameCatalog(dir)).list()).toEqual([]);
  });

  it("rejects a manifest that fails the schema, naming the field", async () => {
    await addGame(
      "broken",
      manifest("broken", { players: { min: 3, max: 2 } }),
    );
    expect(await problemsOf(loadGameCatalog(dir))).toEqual([
      expect.stringContaining("broken: manifest.json players.max"),
    ]);
  });

  it("rejects unreadable JSON", async () => {
    await addGame("bad-json", "{ nope");
    expect(await problemsOf(loadGameCatalog(dir))).toEqual([
      expect.stringContaining("bad-json: cannot read manifest.json"),
    ]);
  });

  it("rejects an id that does not match its folder", async () => {
    await addGame("folder", manifest("other"));
    expect(await problemsOf(loadGameCatalog(dir))).toEqual([
      'folder: manifest id "other" must match its folder',
    ]);
  });

  it("rejects missing entry, icon and cover files, and reports every game", async () => {
    await addGame("no-files", manifest("no-files"), []);
    await addGame("ok", manifest("ok"));
    await addGame("no-cover", manifest("no-cover"), ["index.html", "icon.svg"]);
    expect(await problemsOf(loadGameCatalog(dir))).toEqual([
      'no-cover: cover.path "cover.svg" does not exist',
      'no-files: entry "index.html" does not exist',
      'no-files: icon.path "icon.svg" does not exist',
      'no-files: cover.path "cover.svg" does not exist',
    ]);
  });
});

describe("gameFileUrl", () => {
  it("builds an absolute URL with encoded segments", () => {
    expect(gameFileUrl("http://10.0.0.2:3000", "quiz", "img/my icon.svg")).toBe(
      "http://10.0.0.2:3000/games/quiz/img/my%20icon.svg",
    );
  });
});

describe("catalog routes", () => {
  it("lists the public part of each game and serves its files", async () => {
    await addGame("alpha", manifest("alpha"));
    const app = Fastify();
    await registerCatalogRoutes(app, await loadGameCatalog(dir), dir);

    const list = await app.inject({
      method: "GET",
      url: "/catalog",
      headers: { host: "192.168.1.20:3000" },
    });
    expect(list.statusCode).toBe(200);
    expect(list.json()).toEqual({
      games: [
        {
          id: "alpha",
          name: "Game alpha",
          description: "A test game.",
          type: "party",
          players: { min: 2, max: 4 },
          durationMinutes: 5,
          accessibility: {
            largeText: true,
            reduceFlashing: true,
            noVibration: true,
          },
          icon: {
            url: "http://192.168.1.20:3000/games/alpha/icon.svg",
            alt: "Test icon",
          },
          cover: {
            url: "http://192.168.1.20:3000/games/alpha/cover.svg",
            alt: "Test cover",
          },
        },
      ],
    });

    const icon = await app.inject({
      method: "GET",
      url: "/games/alpha/icon.svg",
    });
    expect(icon.statusCode).toBe(200);
    expect(icon.body).toBe("<svg></svg>");

    const outside = await app.inject({
      method: "GET",
      url: "/games/../../etc/passwd",
    });
    expect(outside.statusCode).toBe(404);
    await app.close();
  });
});
