# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-06

First release: a console (big screen) creates a room, and up to four phones join
it as pads. The lobby updates live. Game sessions, controller layouts, inputs and
haptics are described in the protocol but are not handled by the server or the
frontend yet.

### Added

#### Protocol (`@nexplay/protocol`)

- Protocol version 1, with Zod schemas and TypeScript types for every
  client-to-server and server-to-client event, including the typed Socket.IO
  event maps.
- Socket.IO handshake: protocol version and client role (`console` or `pad`) in
  `auth`.
- Room model: 5-character room codes (no ambiguous characters), player IDs,
  128-bit secret tokens, 4 seats, room phases, players with nickname, avatar
  (12 avatars) and accessibility preferences (large text, reduced flashing, no
  vibration).
- Controller layouts (button, D-pad, joystick, text, choice) and their input
  payloads, haptic presets and patterns, private messages, and game results.
- Limits on payloads, layouts, nicknames and haptics, and timeouts for
  reconnection grace and idle rooms.
- Stable error codes with default messages, and helpers to build ack responses
  (`ackOk`, `ackError`).

#### Server (`@nexplay/server`)

- Fastify HTTP server with Socket.IO (WebSocket only), a `/health` endpoint,
  CORS limited to `FRONTEND_URL`, and graceful shutdown on `SIGINT`/`SIGTERM`.
- Handshake check that rejects clients with an invalid role
  (`INVALID_MESSAGE`) or another protocol version (`VERSION_MISMATCH`).
- Every request payload is validated against its protocol schema before it is
  handled. Invalid payloads get `INVALID_MESSAGE`, or `NICKNAME_INVALID` when
  only the nickname is wrong.
- In-memory rooms:
  - `room:create`, `room:resume` and `room:close` for the console.
  - `room:join` and `room:leave` for pads, with `ROOM_FULL` and
    `NICKNAME_TAKEN` (case-insensitive) checks.
  - Seats go to the lowest free slot. The first player becomes host, and the
    host moves to the lowest remaining slot when the host leaves.
- Reconnection with secret tokens (compared in constant time). A newer
  connection replaces the older one, which receives `REPLACED` and is
  disconnected.
- Grace periods: a disconnected player keeps their seat for 60 s; a disconnected
  console keeps its room for 120 s. Rooms with no activity for 30 minutes are
  closed.
- `room:state` snapshots with a revision number, sent to the whole room after
  each change. Changes made in the same tick are sent as one snapshot, after
  the ack.
- `room:closed` with a reason when a room closes; its sockets are then
  disconnected.
- Production build with tsup. `.env` is loaded if it exists.

#### Web frontend (`@nexplay/web`)

- Vite + React 18 app with the ADR-0004 routes:
  - `/console`: create a room.
  - `/console/room/:code`: lobby with the room code, a QR code and the players.
  - `/pad/:code`: join a room from a phone.
  - `/accessibility`: accessibility statement.
  - A "Page not found" page. Room codes in URLs are checked: a lower-case code
    redirects to upper case, and an invalid one shows "Page not found".
- Console lobby: room code tiles, QR code pointing to the pad page, player slots
  with avatar, host and connection status, a live activity line ("… joined
  the room"), also announced to screen readers, a fullscreen button, and **Close room** with a confirmation
  dialog.
- Pad: join form with nickname, avatar picker and accessibility preferences, and
  the same nickname check as the server. Then a seated view with
  **Leave room**, and an ended view when the room closes, the seat is taken by
  another device, or the connection is lost.
- Realtime client layer: the only code that uses Socket.IO. It provides typed
  requests with a 5 s ack timeout, checks every server payload against the
  protocol schemas, and ignores older `room:state` snapshots.
- Reconnection: the console resumes its room after a reload (token in
  `sessionStorage`), and a pad takes back its seat (token in `localStorage`).
- Readable messages for every protocol and connection error.
- "Soft Clay" design system with Tailwind CSS v4 tokens:
  - Light and dark themes that follow the system until the user picks one with
    the toggle (no flash on load), and a high-contrast mode.
  - Self-hosted fonts (Baloo 2, Nunito), so rooms work on a LAN without
    internet.
  - Text contrast of at least 4.5:1.

#### Tooling and documentation

- TypeScript pnpm monorepo (`apps/`, `packages/`, `games/`) with a root
  `pnpm dev` that starts server and web together, and a shared `.env`
  (`.env.example`).
- Biome lint and format, TypeScript type checking, and Vitest tests for the
  protocol, the server's rooms and handlers, and the web realtime layer.
- GitHub Actions CI (commitlint on PR titles, lint, typecheck, tests) and a
  mirror sync workflow.
- Protocol specification (`docs/protocol.md`), ADRs 0001 to 0008, a local
  development guide, Conventional Commits and branch strategy guides.
- README, contributing guide, code of conduct, license, and issue and pull
  request templates.
