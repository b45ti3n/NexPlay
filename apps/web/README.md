# NexPlay frontend

## Requirements

- Node.js (LTS version)
- pnpm (version given in the root `package.json`)

If `pnpm` is not installed, install it from a directory outside the repository:

```bash
npm install --global pnpm@12.18.0
```

## Run in development

From the repository root:

```bash
pnpm install
pnpm dev
```

Then open the address printed by Vite (usually [http://localhost:5173](http://localhost:5173)). The frontend connects to the Socket.IO server given by `VITE_API_URL` in the root `.env` file. `VITE_PORT` sets the port of the Vite dev server. To join from a phone on the same network, open the network address printed by Vite.

On the console home, create a room. Scan the QR code or open `/pad/<code>` on a phone, then enter a nickname to join. The players in the room and the host are updated live.

To start only the frontend, without the root shortcut:

```bash
pnpm --filter @nexplay/web dev
```

## Routes

| Route                 | Screen                                         |
| --------------------- | ---------------------------------------------- |
| `/`                   | Redirects to `/console`                        |
| `/console`            | Console home: create a room                    |
| `/console/room/:code` | Console lobby: room code, QR code, players     |
| `/pad/:code`          | Phone: join the room (the QR code points here) |
| `/accessibility`      | Accessibility statement                        |
| anything else         | Page not found                                 |

`/dev` (the simulator) is reserved by ADR-0004 and not built yet. Room codes in URLs are checked with the protocol's schema: a lower-case code redirects to its upper-case form, an invalid one shows "Page not found".

## Project structure

```
src/
  main.tsx          Entry point: mounts the router
  app/              Routes, theme tokens (theme.css), 404 page
  features/         One folder per screen family
    console/        Big screen: home, lobby
    pad/            Phone: join form, seated and ended views
    accessibility/  Accessibility statement
  shared/           Used by several features
    ui/             Layout, Button, Notice, typography, Fullscreen button
    routing/        paths.ts: every URL of the app
    errors/         Text shown for each protocol error code
  realtime/         The only code that talks to Socket.IO (see below)
```

Imports go one way: `app` → `features` → `shared` → `realtime`. A feature never imports another feature.

### Realtime layer

`src/realtime/` implements the client side of [`docs/protocol.md`](../../docs/protocol.md). Pages never touch the socket: they read a session's state through `useConsoleSession()` or `usePadSession(code)`, and call its commands (`createRoom`, `closeRoom`, `join`, `leave`…).

- `console/` and `pad/`: one session class per role, its state type, its storage (console: `sessionStorage`, pad: `localStorage`), and one handler per server event.
- Every incoming payload is checked against the protocol schemas; an invalid one is logged and dropped.
- Reconnection follows §11: on every `connect`, the console sends `room:resume` and the pad sends `room:join` with its stored token.

## Styling

Tailwind CSS v4. All colors, fonts and fluid text sizes are tokens in `src/app/theme.css` (`@theme`). The default Tailwind palette is switched off, so components can only use these tokens: change the look there, not in the components.

## Tests and checks

```bash
pnpm --filter @nexplay/web test        # Vitest
pnpm --filter @nexplay/web typecheck
pnpm lint                              # Biome, from the root
```

## Build for production

```bash
pnpm --filter @nexplay/web build
```
