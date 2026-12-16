import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogClient } from "./catalogClient";

const game = {
  id: "quiz",
  name: "Quiz",
  description: "Questions.",
  type: "party",
  players: { min: 2, max: 4 },
  durationMinutes: 10,
  accessibility: { largeText: true, reduceFlashing: true, noVibration: true },
  icon: { url: "http://server:3000/games/quiz/icon.svg", alt: "Quiz icon" },
  cover: { url: "http://server:3000/games/quiz/cover.svg", alt: "Quiz cover" },
};

const reply = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status === 200, status, json: async () => body });

afterEach(() => vi.restoreAllMocks());

describe("CatalogClient", () => {
  it("fetches the catalog once and keeps it", async () => {
    const fetchFn = vi.fn(() => reply({ games: [game] }));
    const client = new CatalogClient(fetchFn, "http://server:3000/catalog");

    await Promise.all([client.load(), client.load()]);
    await client.load();

    expect(fetchFn).toHaveBeenCalledOnce();
    expect(fetchFn).toHaveBeenCalledWith("http://server:3000/catalog");
    expect(client.store.get()).toEqual({ kind: "ready", games: [game] });
    expect(client.find("quiz")).toEqual(game);
    expect(client.find("nope")).toBeUndefined();
  });

  it("reports an HTTP failure and fetches again on retry", async () => {
    const fetchFn = vi
      .fn()
      .mockReturnValueOnce(reply({}, 500))
      .mockReturnValueOnce(reply({ games: [] }));
    const client = new CatalogClient(fetchFn, "/catalog");

    await client.load();
    expect(client.store.get()).toEqual({ kind: "error", reason: "HTTP 500" });

    await client.load();
    expect(client.store.get()).toEqual({ kind: "ready", games: [] });
  });

  it("rejects a response that does not match the protocol", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const client = new CatalogClient(
      () => reply({ games: [{ ...game, players: { min: 0, max: 9 } }] }),
      "/catalog",
    );

    await client.load();

    expect(client.store.get()).toMatchObject({ kind: "error" });
  });

  it("reports a network failure", async () => {
    const client = new CatalogClient(
      () => Promise.reject(new TypeError("Failed to fetch")),
      "/catalog",
    );
    await client.load();
    expect(client.store.get()).toEqual({
      kind: "error",
      reason: "Failed to fetch",
    });
  });
});
