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

The recommended command starts both services:

```bash
pnpm dev
```

Watch the terminal for both startup messages:

- The backend reports `NexPlay server listening on port 3001`.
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

The frontend proxies its WebSocket connection to the backend on port `3001`.
To use another port, set `NEXPLAY_SERVER_PORT` to the same value for both
commands. For example:

```bash
NEXPLAY_SERVER_PORT=3002 pnpm --filter @nexplay/server dev
NEXPLAY_SERVER_PORT=3002 pnpm --filter @nexplay/web dev
```

## 3. Create a room on the console

1. On the TV or computer, open the local URL printed by Vite.
2. Select **Create a room**.
3. Keep the lobby open. It displays the room code and a QR code for players to
   join.

## 4. Join from a phone

1. Connect the phone to the same Wi-Fi network as the computer running NexPlay.
2. Scan the lobby QR code, or open the Vite **network URL** on the phone and add
   `/c/<room-code>` to it. For example:
   `http://192.168.1.20:5173/c/AB234`.
   Use the network URL and port Vite actually printed; `localhost` on a phone
   refers to the phone itself.
3. Enter a nickname, choose an avatar, and select **Join room**.
4. The player appears in the console lobby. The first player to join is marked
   as host; later arrivals appear in the same live list.
5. Select **Leave room** on the phone when finished.

The lobby supports up to four players. If a room code is invalid, the room is
full, or the server cannot be reached, the phone displays an error on the join
screen.
