# Local development: create a room

This guide starts the NexPlay backend and web frontend, then joins a room from a
phone. Rooms are stored in memory, so restarting the backend closes them.

## 1. Prerequisites

- Node.js LTS
- pnpm 12.18.0

From the repository root, install the dependencies once:

```bash
pnpm install
```

## 2. Start the backend and frontend

Both services read their settings from the `.env` file at the repository root.
Copy `.env.example` to `.env` and fill it in:

| Variable       | Used by  | Example                 | Meaning                                                                                  |
| -------------- | -------- | ----------------------- | ---------------------------------------------------------------------------------------- |
| `SERVER_PORT`  | backend  | `3000`                  | port of the HTTP and Socket.IO server (default `3000`)                                   |
| `FRONTEND_URL` | backend  | `http://localhost:5173` | origin allowed by CORS (the address the frontend is opened at)                           |
| `GAMES_DIR`    | backend  | `../../games`           | folder of the games, relative to `apps/server` (default `games/` at the repository root) |
| `VITE_PORT`    | frontend | `5173`                  | port of the Vite development server (default `5173`)                                     |
| `VITE_API_URL` | frontend | `http://localhost:3000` | address the frontend connects its socket to                                              |

To play from a phone, `localhost` refers to the phone itself: use the
computer's network address in `VITE_API_URL` and `FRONTEND_URL` (for example
`http://192.168.1.20:3000` and `http://192.168.1.20:5173`), and open the
frontend at that address on the computer too.

The recommended command starts both services:

```bash
pnpm dev
```

Watch the terminal for both startup messages:

- The backend logs `Loaded 3 game(s) from …/games`, then
  `Server listening at http://…:3000` (the `SERVER_PORT` value). An invalid
  game stops it here, with a message naming the file and the problem.
- Vite prints a local URL, usually `http://localhost:5173`, and a network URL.

Keep this terminal open while playing. If Vite's default port is busy, use the
URL it prints instead.

### Start services in separate terminals (optional)

Run each command from the repository root:

```bash
pnpm --filter @nexplay/server dev
```

```bash
pnpm --filter @nexplay/web dev
```

The frontend connects directly to `VITE_API_URL` (there is no proxy). To use
another backend port, change `SERVER_PORT` and the port in `VITE_API_URL`
together. A variable already set in the shell takes precedence over `.env`:

```bash
SERVER_PORT=3002 pnpm --filter @nexplay/server dev
VITE_API_URL=http://localhost:3002 pnpm --filter @nexplay/web dev
```

## 3. Create a room on the console

1. On the TV or computer, open the local URL printed by Vite. It opens the
   console home at `/console`.
2. Select **Create room**. The lobby opens at `/console/room/<room-code>`.
3. Keep the lobby open. It displays the room code and a QR code for players to
   join.

## 4. Join from a phone

1. Connect the phone to the same Wi-Fi network as the computer running NexPlay.
2. Scan the lobby QR code, or open the Vite **network URL** on the phone and add
   `/pad/<room-code>` to it. For example:
   `http://192.168.1.20:5173/pad/AB234`.
   Use the network URL and port Vite actually printed; `localhost` on a phone
   refers to the phone itself.
3. Enter a nickname, choose an avatar, and select **Join room**.
4. The player appears in the console lobby. The first player to join is marked
   as host; later arrivals appear in the same live list.
5. Select **Leave room** on the phone when finished. Select **Close room** on
   the console, then confirm, to end the room for everyone.

The lobby supports up to four players. If a room code is invalid, the room is
full, or the server cannot be reached, the phone displays an error on the join
screen.

## 5. Choose and start a game

1. In the console lobby, select **Choose a game**. The game library opens at
   `/console/room/<room-code>/catalog`: an endless carousel of game cards,
   with the selected game in the center and its details in a panel on the
   right.
2. Press ← and → (keyboard or TV remote), use the round arrow buttons, or
   click a neighbouring card. The carousel loops: after the last game comes
   the first. The game in the center becomes the room's selected game, so the
   lobby shows it too and it survives a reload.
3. A game whose player range does not fit the room shows why (for example
   "Needs at least 2 players · 1 in the room"), and **Start game** stays
   disabled.
4. Press Enter, or select **Start game**. Games cannot run yet: the console
   shows a "Now playing" placeholder. **Back to lobby** ends it.

The `games/sample-*` folders are placeholders: their manifests are real, their
pages are not playable.
