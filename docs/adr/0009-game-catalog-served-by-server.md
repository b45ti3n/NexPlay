# ADR-0009: Game catalog loaded by the server and served over HTTP

- **Status:** Proposed
- **Date:** 2026-12-16
- **Deciders:** project team

## Context

ADR-0006 says the catalog "is generated at build time by scanning `games/*/manifest.json`". Two parts of the platform need it:

- the **server**, to check `host:command` (`selectGame` and `start` answer `GAME_NOT_FOUND`, `NOT_ENOUGH_PLAYERS` or `TOO_MANY_PLAYERS`, protocol §7);
- the **console**, to show the catalog screen (name, description, player range, duration, accessibility, icon).

A catalog bundled into the web app at build time would give the console and the server two copies of the same list, which can drift apart. The web app would also have to know the folder layout of `games/`, and the console could offer games the server refuses.

## Options considered

1. **Build-time catalog file, shared by both apps.** A script writes `catalog.json`; Vite bundles it and the server reads it. One more build step to keep in sync, and the web app must be rebuilt for every new game.
2. **The web app imports the manifests through Vite.** No script, but the server still needs its own copy, and the web app depends on the repository layout.
3. **The server loads `games/*/manifest.json` at startup and serves the catalog over HTTP.** One source of truth, the same one that validates host commands. Adding a game is still adding a folder, plus a server restart.

## Decision

Option 3. At startup the server reads every `games/<id>/manifest.json` (folder: `GAMES_DIR`, default the repository's `games/`). It checks each one with `GameManifestSchema`, checks that `id` matches its folder, and checks that `entry`, `icon.path` and `cover.path` exist. **Any invalid game stops the server** with a message naming the problem, so the check stays as strict as a build step. The server then serves:

- `GET /catalog`: `CatalogResponse` (`packages/protocol`), the public part of each manifest, with absolute icon and cover URLs;
- `GET /games/<id>/<file>`: the game folders (icons and covers now, the iframe entry later).

This supersedes the catalog sentence of ADR-0006. The rest of ADR-0006 (sandboxed iframe, SDK, heartbeat) is unchanged.

## Consequences

- The console and the server always agree on which games exist and how many players each needs.
- The console fetches the catalog from `VITE_API_URL`, so the server answers cross-origin requests from `FRONTEND_URL` (CORS), with the same rule as Socket.IO.
- A broken manifest is caught when the server starts, not in front of players. The cost: one bad game blocks the whole server until it is fixed or removed.
- Adding or changing a game needs a server restart (no hot reload). This is acceptable while games live in the repository.
- Game files are served by the API server. If they later move to a CDN, only the URLs in `GET /catalog` change.
