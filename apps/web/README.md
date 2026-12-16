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

On the console home, create a room. Scan the QR code or open `/pad/<code>` on a phone, then enter a nickname to join. The players in the room and the host are updated live. **Choose a game** opens the game library, whose list comes from the server's `GET /catalog` (ADR-0009).

To start only the frontend, without the root shortcut:

```bash
pnpm --filter @nexplay/web dev
```

## Routes

| Route                         | Screen                                                                                                |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- |
| `/`                           | Redirects to `/console`                                                                               |
| `/console`                    | Console home: create a room                                                                           |
| `/console/room/:code`         | Console lobby: room code, QR code, players, selected game; the "Now playing" screen while a game runs |
| `/console/room/:code/catalog` | Console game library: an endless carousel of game cards (← →), details on the right, start a game     |
| `/pad/:code`                  | Phone: join the room (the QR code points here)                                                        |
| `/accessibility`              | Accessibility statement                                                                               |
| anything else                 | Page not found                                                                                        |

`/dev` (the simulator) is reserved by ADR-0004 and not built yet. Room codes in URLs are checked with the protocol's schema: a lower-case code redirects to its upper-case form, an invalid one shows "Page not found".

## Project structure

```
src/
  main.tsx          Entry point: mounts the router
  app/              Routes, theme tokens (theme.css), 404 page
  features/         One folder per screen family
    console/        Big screen: home, lobby, game library, play screen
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

`src/realtime/` implements the client side of [`docs/protocol.md`](../../docs/protocol.md). Pages never touch the socket: they read a session's state through `useConsoleSession()` or `usePadSession(code)`, and call its commands (`createRoom`, `closeRoom`, `hostCommand`, `join`, `leave`…).

- `console/` and `pad/`: one session class per role, its state type, its storage (console: `sessionStorage`, pad: `localStorage`), and one handler per server event.
- Every incoming payload is checked against the protocol schemas; an invalid one is logged and dropped.
- Reconnection follows §11: on every `connect`, the console sends `room:resume` and the pad sends `room:join` with its stored token.

## Styling: the "Soft Clay" charter

Tailwind CSS v4. Every color, font, shadow, radius and fluid text size is a token in `src/app/theme.css` (`@theme`). The default Tailwind palette is switched off, so components can only use these tokens: change the look there, not in the components. The reference design is the "nexplay UI directions" canvas (B2 · Soft Clay).

- **Colors:** peach page (`page`), white cards (`card`), plum text (`ink`, `ink-muted`, `ink-subtle`), mint main action (`primary`), and one color per seat (`player-0` to `player-3`, plus `player-4` for the fifth room-code tile).
- **Type:** Baloo 2 for titles and buttons (`font-display`), Nunito for text (`font-sans`). Both are self-hosted through Fontsource, so nothing is loaded from Google: rooms work on a LAN without internet.
- **Spacing:** one scale for every screen, written down at the top of `shared/ui/layout.tsx`. Content is a centered column of at most 1152 px, with header and footer aligned to it. Between sections: 8 (32 px); inside a group: 6; between a label and its control, and between controls: 3; between a title and its lead: 2.
- **Shapes:** very rounded cards (`rounded-card`), pill buttons, the clay shadow under the main button (`shadow-clay`).
- **Avatars:** the 12 protocol avatars are glyphs on a disc (`shared/ui/Avatar.tsx`), colored by seat once the player is in the room.
- **Appearances:** light or dark. The page follows the system until someone uses the sun/moon toggle in the header (`shared/ui/ThemeToggle.tsx`); the choice is then saved on that device (`localStorage`, `nexplay.theme`). The theme is the `data-theme` attribute on `<html>`, set by a small script in `index.html` before the first paint so a dark room never flashes light. Increase Contrast gives stronger text and outlines with Increase Contrast (`prefers-contrast: more`, the `contrast-more:` variant). The overrides sit at the end of `theme.css`. Player colors stay pastel in every appearance; what sits on them uses `on-player`. The QR code is always dark on `qr-paper`, because phones fail to scan an inverted code or one without a light quiet zone.
- **Accessibility:** every text color pair is at least 4.5:1, in all three appearances. Focus and selection use `ink`, because the mint is too light for a 3:1 outline on white. A status dot always comes with a word. Text on the TV is never smaller than 16 px.
- **Writing:** sentence case everywhere; actions are a verb plus "room" (**Create room**, **Join room**, **Leave room**, **Close room**). An action that cannot be undone asks first in a `ConfirmDialog`, with focus on **Cancel**.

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
