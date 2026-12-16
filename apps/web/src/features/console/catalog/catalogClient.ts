import { type CatalogGame, CatalogResponseSchema } from "@nexplay/protocol";
// The store module directly: the realtime index starts the sessions.
import { createStore } from "../../../realtime/store";

export type CatalogState =
  | { kind: "loading" }
  | { kind: "ready"; games: CatalogGame[] }
  /** `reason` is for the console log; the screen shows its own text. */
  | { kind: "error"; reason: string };

type Fetch = (url: string) => Promise<Pick<Response, "ok" | "status" | "json">>;

/**
 * The game catalog, from the server's `GET /catalog` (protocol §15). The list
 * only changes when the server restarts, so it is fetched once and kept; a
 * failed fetch can be retried. The response is checked with the protocol's
 * schema, like every socket payload.
 */
export class CatalogClient {
  readonly store = createStore<CatalogState>({ kind: "loading" });
  private pending: Promise<void> | null = null;

  constructor(
    private readonly fetchFn: Fetch,
    private readonly url: string,
  ) {}

  /** Fetches the list unless it is already here or on its way. */
  load(): Promise<void> {
    if (this.store.get().kind === "ready") return Promise.resolve();
    this.pending ??= this.fetchCatalog().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  /** Looks a game up in the loaded list. */
  find(id: string | null | undefined): CatalogGame | undefined {
    const state = this.store.get();
    if (!id || state.kind !== "ready") return undefined;
    return state.games.find((game) => game.id === id);
  }

  private async fetchCatalog() {
    this.store.set({ kind: "loading" });
    try {
      const response = await this.fetchFn(this.url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const parsed = CatalogResponseSchema.safeParse(await response.json());
      if (!parsed.success) {
        console.warn("Invalid catalog response", parsed.error.issues);
        throw new Error("Invalid catalog response");
      }
      this.store.set({ kind: "ready", games: parsed.data.games });
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      this.store.set({ kind: "error", reason });
    }
  }
}
