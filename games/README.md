# Games

Each game is a folder `games/<id>/` with a `manifest.json` (checked against
`GameManifestSchema` in `packages/protocol`), its `entry` page, its icon (small, square) and its cover (the 3:4 card art
shown in the game library).
The server loads every folder at startup and serves the catalog at
`GET /catalog` ([ADR-0009](../docs/adr/0009-game-catalog-served-by-server.md)).
A game with an invalid manifest, an id that differs from its folder, or a
missing entry, icon or cover file stops the server with a message naming the problem.

The `sample-*` games are placeholders for building the catalog: their
manifests are real, their pages are not playable. Remove them once real games
exist.
